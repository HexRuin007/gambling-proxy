import express from "express";
import cors from "cors";

const app = express();

/*
    Put your REAL wheel server here.
    Example:
    const TARGET_SERVER = "https://your-wheel-server.up.railway.app";
*/
const TARGET_SERVER = process.env.TARGET_SERVER || "https://gambling-backend-production.up.railway.app/";

const PORT = process.env.PORT || 3000;

app.use(cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Banker-Pin"]
}));

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
    res.json({
        ok: true,
        service: "TT Wheel Proxy",
        target: TARGET_SERVER,
        usage: "Use /proxy/ followed by your wheel server endpoint, for example /proxy/state or /proxy/spin"
    });
});

app.get("/health", (req, res) => {
    res.json({ ok: true });
});

async function proxyRequest(req, res) {
    try {
        const path = req.params[0] || "";
        const query = req.url.includes("?")
            ? req.url.substring(req.url.indexOf("?"))
            : "";

        const targetUrl = `${TARGET_SERVER.replace(/\/$/, "")}/${path}${query}`;

        const headers = {
            "Content-Type": req.headers["content-type"] || "application/json"
        };

        if (req.headers.authorization) {
            headers.Authorization = req.headers.authorization;
        }

        if (req.headers["x-banker-pin"]) {
            headers["X-Banker-Pin"] = req.headers["x-banker-pin"];
        }

        const options = {
            method: req.method,
            headers
        };

        if (!["GET", "HEAD"].includes(req.method)) {
            options.body = JSON.stringify(req.body || {});
        }

        const response = await fetch(targetUrl, options);
        const contentType = response.headers.get("content-type") || "text/plain";
        const body = await response.text();

        res.status(response.status);
        res.setHeader("Content-Type", contentType);
        res.send(body);
    } catch (err) {
        console.error("Proxy error:", err);
        res.status(500).json({
            ok: false,
            error: "Proxy failed",
            details: String(err.message || err)
        });
    }
}

app.all("/proxy/*", proxyRequest);

app.listen(PORT, () => {
    console.log(`TT Wheel Proxy running on port ${PORT}`);
    console.log(`Forwarding to: ${TARGET_SERVER}`);
});
