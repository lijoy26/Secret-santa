
function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);

  return Array.from(bytes, b =>
    b.toString(16).padStart(2, "0")
  ).join("");
}

function shuffle(a) {
  const out = [...a];

  for (let i = out.length - 1; i > 0; i--) {
    const x = new Uint32Array(1);
    crypto.getRandomValues(x);

    const j = x[0] % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }

  return out;
}

// POST /api/draw
async function createDraw(request, env) {
  try {
    const body = await request.json();

    if (!env.ADMIN_PASSWORD) {
      return Response.json(
        { error: "Admin password is not configured." },
        { status: 500 }
      );
    }

    if (
      typeof body.password !== "string" ||
      body.password !== env.ADMIN_PASSWORD
    ) {
      return Response.json(
        { error: "Incorrect admin password." },
        { status: 401 }
      );
    }

    if (!Array.isArray(body.names)) {
      return Response.json(
        { error: "Enter participant names." },
        { status: 400 }
      );
    }

    const names = body.names
      .map(n => String(n).trim())
      .filter(Boolean);

    if (names.length < 2) {
      return Response.json(
        { error: "Add at least 2 participants." },
        { status: 400 }
      );
    }

    if (names.length > 100) {
      return Response.json(
        { error: "Maximum 100 participants per draw." },
        { status: 400 }
      );
    }

    const normalized = names.map(n =>
      n.toLocaleLowerCase()
    );

    if (new Set(normalized).size !== names.length) {
      return Response.json(
        {
          error: "Names must be unique (including capitalization)."
        },
        { status: 400 }
      );
    }

    if (names.some(n => n.length > 80)) {
      return Response.json(
        {
          error: "Each name must be 80 characters or fewer."
        },
        { status: 400 }
      );
    }

    // Random circular ordering guarantees no self-assignment.
    const order = shuffle(
      names.map((name, i) => ({ name, i }))
    );

    const recipients = new Map();

    order.forEach((person, i) => {
      recipients.set(
        person.i,
        order[(i + 1) % order.length].name
      );
    });

    const drawId = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    const statements = [];
    const links = [];

    for (let i = 0; i < names.length; i++) {
      const token = randomToken();

      statements.push(
        env.DB.prepare(
          `INSERT INTO participants
          (draw_id, name, token, recipient_name, created_at)
          VALUES (?, ?, ?, ?, ?)`
        ).bind(
          drawId,
          names[i],
          token,
          recipients.get(i),
          createdAt
        )
      );

      links.push({
        name: names[i],
        url: new URL(
          "/?token=" + token,
          request.url
        ).toString()
      });
    }

    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO draws
        (id, created_at, participant_count)
        VALUES (?, ?, ?)`
      ).bind(
        drawId,
        createdAt,
        names.length
      ),
      ...statements
    ]);

    return Response.json(
      { ok: true, links },
      {
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );

  } catch (e) {
    return Response.json(
      {
        error: "Unable to create the draw. Check that the database is configured."
      },
      { status: 500 }
    );
  }
}

// GET /api/reveal/:token
async function revealRecipient(token, env) {
  if (!/^[a-f0-9]{64}$/.test(token)) {
    return Response.json(
      { error: "This private link is invalid." },
      {
        status: 404,
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );
  }

  const row = await env.DB.prepare(
    `SELECT recipient_name
     FROM participants
     WHERE token = ?
     LIMIT 1`
  ).bind(token).first();

  if (!row) {
    return Response.json(
      {
        error: "This private link is invalid or unavailable."
      },
      {
        status: 404,
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );
  }

  return Response.json(
    { recipient: row.recipient_name },
    {
      headers: {
        "Cache-Control": "no-store, private"
      }
    }
  );
}

// Main Worker
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Create Secret Santa draw
    if (
  (url.pathname === "/api/create" ||
   url.pathname === "/api/draw") &&
  request.method === "POST"
) {
      return createDraw(request, env);
    }

    // Reveal recipient
    if (
      url.pathname.startsWith("/api/reveal/") &&
      request.method === "GET"
    ) {
      const token = url.pathname
        .slice("/api/reveal/".length);

      if (token.includes("/")) {
        return Response.json(
          { error: "This private link is invalid." },
          { status: 404 }
        );
      }

      try {
        return await revealRecipient(token, env);
      } catch (e) {
        return Response.json(
          { error: "Unable to retrieve the recipient." },
          { status: 500 }
        );
      }
    }

    // Serve website files
    return env.ASSETS.fetch(request);
  }
};
