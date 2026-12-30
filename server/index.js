import "dotenv/config";
import express from "express";
import session from "express-session";
import MongoStore from "connect-mongo";
import mongoose from "mongoose";
import multer from "multer";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { vehicleSchema, inquirySchema, imageExtension } from "./validation.js";
import { applyPhotoOrder, validatePhotoOrder } from "../src/vehiclePhotoOrder.js";
const {
  MONGODB_URI,
  SESSION_SECRET,
  ADMIN_USERNAME,
  ADMIN_PASSWORD_HASH,
  APP_ORIGIN = "http://localhost:5173",
  NODE_ENV,
  PORT = 3001,
} = process.env;
if (
  !MONGODB_URI ||
  !SESSION_SECRET ||
  SESSION_SECRET.length < 32 ||
  !ADMIN_USERNAME ||
  !ADMIN_PASSWORD_HASH
)
  throw new Error(
    "See .env.example: MongoDB, session secret and admin credentials required.",
  );
await mongoose.connect(MONGODB_URI);
const app = express(),
  prod = NODE_ENV === "production";
if (prod) app.set("trust proxy", 1);
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", "data:"],
        mediaSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'"],
      },
    },
  }),
);
app.use(express.json({ limit: "32kb" }));
app.use(
  "/api",
  session({
    name: "amz.sid",
    secret: SESSION_SECRET,
    store: MongoStore.create({ mongoUrl: MONGODB_URI }),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: prod,
      sameSite: "strict",
      maxAge: 8 * 60 * 60 * 1000,
    },
  }),
);
app.use("/api", (req, res, next) => {
  if (
    !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
    req.get("origin") !== APP_ORIGIN
  )
    return res.status(403).json({ error: "Ungültige Herkunft." });
  next();
});
const Vehicle = mongoose.model(
  "Vehicle",
  new mongoose.Schema(
    {
      make: String,
      model: String,
      year: Number,
      mileage: Number,
      fuel: String,
      transmission: String,
      price: Number,
      power: Number,
      color: String,
      body: String,
      description: String,
      registration: String,
      trim: String,
      equipment: String,
      doors: Number,
      seats: Number,
      owners: Number,
      stockNumber: String,
      emissionClass: String,
      drive: String,
      vehicleCondition: String,
      taxLabel: String,
      financeMode: String,
      financeAnnual: Number,
      financeMonths: Number,
      financeDownPct: Number,
      financeBalloonPct: Number,
      leaseMonthly: Number,
      leaseMonths: Number,
      leaseDown: Number,
      leaseKmYear: Number,
      financeNote: String,
      status: String,
      demo: { type: Boolean, default: false },
      photos: [String],
    },
    { timestamps: true },
  ),
);
const Inquiry = mongoose.model(
  "Inquiry",
  new mongoose.Schema(
    {
      kind: String,
      name: String,
      email: String,
      phone: String,
      data: mongoose.Schema.Types.Mixed,
      status: String,
      photos: [String],
      consentAt: Date,
    },
    { timestamps: true },
  ),
);
const User = mongoose.model(
  "User",
  new mongoose.Schema(
    {
      username: { type: String, unique: true },
      passwordHash: String,
      role: { type: String, enum: ["owner", "employee"] },
    },
    { timestamps: true },
  ),
);
await User.updateOne(
  { username: ADMIN_USERNAME },
  { $setOnInsert: { passwordHash: ADMIN_PASSWORD_HASH, role: "owner" } },
  { upsert: true },
);
const mediaRoot = path.resolve(process.env.MEDIA_DIR || "var/media"),
  publicMedia = path.join(mediaRoot, "vehicles"),
  privateMedia = path.join(mediaRoot, "inquiries");
await Promise.all([
  mkdir(publicMedia, { recursive: true }),
  mkdir(privateMedia, { recursive: true }),
]);
app.use(
  "/vehicle-media",
  express.static(publicMedia, { dotfiles: "deny", maxAge: "1d" }),
);
const uploadPhotos = (max) => multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: max, fields: 1, fieldSize: 32000 },
}).array("photos", max);
const upload = uploadPhotos(8), vehicleUpload = uploadPhotos(24);
async function saveImages(files, dir) {
  const ext = files.map((f) => imageExtension(f.buffer));
  if (ext.some((x) => !x))
    throw Error("Nur gültige JPEG-, PNG-, WebP- und AVIF-Bilder sind erlaubt.");
  const names = [];
  try {
    for (let i = 0; i < files.length; i++) {
      const name = randomUUID() + "." + ext[i];
      await writeFile(path.join(dir, name), files[i].buffer, { flag: "wx" });
      names.push(name);
    }
    return names;
  } catch (e) {
    await Promise.allSettled(names.map((n) => unlink(path.join(dir, n))));
    throw e;
  }
}
const auth = (req, res, next) =>
  req.session.user
    ? next()
    : res.status(401).json({ error: "Bitte anmelden." });
const validateId = (req, res, next) =>
  mongoose.isValidObjectId(req.params.id)
    ? next()
    : res.status(404).json({ error: "Nicht gefunden." });
const limit = (max) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Zu viele Anfragen. Bitte später erneut versuchen." },
  });
app.post("/api/login", limit(8), async (req, res) => {
  const { username, password } = req.body || {};
  if (
    typeof username !== "string" ||
    typeof password !== "string" ||
    username.length > 100 ||
    password.length > 300
  )
    return res.status(400).json({ error: "Ungültige Eingabe." });
  const user = await User.findOne({ username });
  const [salt, hash] = (
    user?.passwordHash || "invalid:" + "0".repeat(128)
  ).split(":");
  const actual = scryptSync(password, salt, 64),
    expected = Buffer.from(hash || "", "hex");
  if (
    !user ||
    actual.length !== expected.length ||
    !timingSafeEqual(actual, expected)
  )
    return res.status(401).json({ error: "Anmeldedaten sind nicht korrekt." });
  req.session.regenerate((err) => {
    if (err)
      return res.status(500).json({ error: "Anmeldung fehlgeschlagen." });
    req.session.user = { username: user.username, role: user.role };
    req.session.save((err) =>
      err
        ? res.status(500).json({ error: "Anmeldung fehlgeschlagen." })
        : res.json(req.session.user),
    );
  });
});
app.get("/api/session", auth, (req, res) => res.json(req.session.user));
app.post("/api/logout", auth, (req, res) =>
  req.session.destroy((err) =>
    err ? res.sendStatus(500) : res.clearCookie("amz.sid").json({ ok: true }),
  ),
);
app.get("/api/vehicles", async (req, res) =>
  res.json(
    await Vehicle.find({ status: "available" }).sort({ createdAt: -1 }).lean(),
  ),
);
app.get("/api/vehicles/:id", validateId, async (req, res) => {
  const v = await Vehicle.findOne({
    _id: req.params.id,
    status: "available",
  }).lean();
  v ? res.json(v) : res.status(404).json({ error: "Fahrzeug nicht gefunden." });
});
app.post("/api/inquiries", limit(15), upload, async (req, res) => {
  const p = inquirySchema.parse(JSON.parse(req.body.payload));
  const d = p.data;
  if (
    p.kind === "ankauf" &&
    (!d.make || !d.model || !d.year || !d.mileage || !d.fuel || !d.condition)
  )
    return res
      .status(400)
      .json({ error: "Bitte vervollständigen Sie die Fahrzeugdaten." });
  if (p.kind !== "ankauf" && !d.message?.trim())
    return res
      .status(400)
      .json({ error: "Bitte geben Sie Ihre Nachricht ein." });
  const photos = await saveImages(req.files || [], privateMedia);
  try {
    await Inquiry.create({
      kind: p.kind,
      name: d.name,
      email: d.email,
      phone: d.phone,
      data: d,
      photos,
      status: "new",
      consentAt: new Date(),
    });
    res.status(201).json({ ok: true });
  } catch (e) {
    await Promise.allSettled(
      photos.map((n) => unlink(path.join(privateMedia, n))),
    );
    throw e;
  }
});
app.use("/api/admin", auth);
app.get("/api/admin/vehicles", async (req, res) =>
  res.json(await Vehicle.find().sort({ createdAt: -1 }).lean()),
);
async function saveVehicle(req, res) {
  const payload = JSON.parse(req.body.payload);
  const { photos: requested, ...p } = vehicleSchema.parse(payload);
  const old = req.params.id ? await Vehicle.findById(req.params.id) : null;
  if (req.params.id && !old)
    return res.status(404).json({ error: "Nicht gefunden." });
  const previous = old?.photos || [],
    kept = requested ?? previous;
  if (
    kept.some((x) => !previous.includes(x)) ||
    new Set(kept).size !== kept.length ||
    kept.length + (req.files || []).length > 24
  )
    return res
      .status(400)
      .json({ error: "Maximal 24 gültige Fotos je Fahrzeug." });
  let order;
  try { order=validatePhotoOrder(payload.photoOrder,kept.length+(req.files||[]).length); }
  catch (e) { return res.status(400).json({error:e.message}); }
  const names = await saveImages(req.files || [], publicMedia);
  const photos = applyPhotoOrder([...kept, ...names.map((n) => "/vehicle-media/" + n)],order);
  let v;
  try {
    v = old
      ? await Vehicle.findByIdAndUpdate(
          old._id,
          {
            $set: { ...p, photos },
            $unset: Object.fromEntries(
              [
                "doors",
                "seats",
                "owners",
                "financeAnnual",
                "financeMonths",
                "financeDownPct",
                "financeBalloonPct",
                "leaseMonthly",
                "leaseMonths",
                "leaseDown",
                "leaseKmYear",
              ]
                .filter((k) => p[k] === undefined)
                .map((k) => [k, ""]),
            ),
          },
          { new: true },
        )
      : await Vehicle.create({ ...p, photos });
  } catch (e) {
    await Promise.allSettled(
      names.map((n) => unlink(path.join(publicMedia, n))),
    );
    throw e;
  }
  await Promise.allSettled(
    previous
      .filter((n) => !kept.includes(n))
      .map((n) => unlink(path.join(publicMedia, path.basename(n)))),
  );
  res.json(v);
}
app.post("/api/admin/vehicles", vehicleUpload, saveVehicle);
app.patch("/api/admin/vehicles/:id", validateId, vehicleUpload, saveVehicle);
app.delete("/api/admin/vehicles/:id", validateId, async (req, res) => {
  if (req.session.user.role !== "owner")
    return res
      .status(403)
      .json({ error: "Nur der Inhaber darf Fahrzeuge löschen." });
  const v = await Vehicle.findByIdAndDelete(req.params.id);
  if (!v) return res.status(404).json({ error: "Nicht gefunden." });
  await Promise.allSettled(
    v.photos.map((n) => unlink(path.join(publicMedia, path.basename(n)))),
  );
  res.json({ ok: true });
});
app.get("/api/admin/inquiries", async (req, res) =>
  res.json(await Inquiry.find().sort({ createdAt: -1 }).lean()),
);
app.patch("/api/admin/inquiries/:id", validateId, async (req, res) => {
  if (!["new", "processing", "closed"].includes(req.body.status))
    return res.status(400).json({ error: "Ungültiger Status." });
  const i = await Inquiry.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { new: true },
  );
  i ? res.json(i) : res.status(404).json({ error: "Nicht gefunden." });
});
app.delete("/api/admin/inquiries/:id", validateId, async (req, res) => {
  if (req.session.user.role !== "owner")
    return res.status(403).json({ error: "Nur der Inhaber darf Anfragen löschen." });
  const inquiry = await Inquiry.findById(req.params.id);
  if (!inquiry) return res.json({ ok: true });
  const photos = inquiry.photos || [];
  if (photos.some(name => !/^[a-f0-9-]{36}\.(jpg|png|webp|avif)$/.test(name)))
    return res.status(400).json({ error: "Ungültige Fotoreferenzen. Die Anfrage wurde nicht gelöscht." });
  const removed = await Promise.allSettled(photos.map(async name => {
    try { await unlink(path.join(privateMedia, name)); }
    catch (error) { if (error.code !== "ENOENT") throw error; }
  }));
  if (removed.some(result => result.status === "rejected"))
    return res.status(500).json({ error: "Nicht alle Fotos konnten gelöscht werden. Die Anfrage bleibt erhalten. Bitte erneut versuchen." });
  await Inquiry.deleteOne({ _id: inquiry._id });
  res.json({ ok: true });
});
app.get(
  "/api/admin/inquiries/:id/photos/:index",
  validateId,
  async (req, res) => {
    const i = await Inquiry.findById(req.params.id);
    const name = i?.photos[Number(req.params.index)];
    if (!name) return res.sendStatus(404);
    res.set("Cache-Control", "private, no-store");
    res.sendFile(path.join(privateMedia, path.basename(name)));
  },
);
app.use("/api", (req, res) =>
  res.status(404).json({ error: "Nicht gefunden." }),
);
app.use(express.static("dist"));
app.get("/{*path}", (req, res) =>
  res.sendFile(path.resolve("dist/index.html")),
);
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (
    err.name === "ZodError" ||
    err instanceof SyntaxError ||
    err instanceof multer.MulterError ||
    err.message?.startsWith("Nur gültige")
  )
    return res
      .status(400)
      .json({ error: "Bitte prüfen Sie Ihre Angaben und Bilddateien." });
  console.error(err.name);
  res
    .status(500)
    .json({ error: "Serverfehler. Bitte versuchen Sie es später erneut." });
});
app.listen(PORT, () => console.log("AMZ API on " + PORT));
