import "dotenv/config";
import express from "express";
import cors from "cors";
import OpenAI from "openai";

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const model = process.env.OPENAI_MODEL || "gpt-5-mini";

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/recomendar", async (req, res) => {
  try {
    const {
      distanciaKm,
      duracionSegundos,
      gastosTotales,
      recargoNocturno,
      recargoFestivo,
      esNocturno,
      esFestivo,
      moneda = "Bs",
    } = req.body || {};

    if (
      typeof distanciaKm !== "number" ||
      typeof duracionSegundos !== "number" ||
      typeof gastosTotales !== "number"
    ) {
      return res.status(400).json({ error: "Datos incompletos" });
    }

    const minutos = Math.max(0, duracionSegundos / 60.0);
    const prompt = [
      "Eres un asistente de tarifario para taxis.",
      "Calcula una tarifa recomendada (precio minimo) en la moneda indicada.",
      "Considera distancia, tiempo, gastos y recargos si aplican.",
      "Devuelve SOLO un numero con 2 decimales, sin texto extra.",
      "",
      `Distancia_km: ${distanciaKm}`,
      `Duracion_min: ${minutos}`,
      `Gastos_totales: ${gastosTotales}`,
      `Recargo_nocturno: ${recargoNocturno ?? 0}`,
      `Recargo_festivo: ${recargoFestivo ?? 0}`,
      `Es_nocturno: ${Boolean(esNocturno)}`,
      `Es_festivo: ${Boolean(esFestivo)}`,
      `Moneda: ${moneda}`,
    ].join("\n");

    const response = await client.responses.create({
      model,
      input: prompt,
    });

    const text = response.output_text || "";
    const value = parseFloat(text.replace(/[^\d.,]/g, "").replace(",", "."));
    if (Number.isNaN(value)) {
      return res.status(502).json({ error: "Respuesta invalida del modelo" });
    }

    res.json({ recomendado: value, moneda });
  } catch (err) {
    res.status(500).json({ error: "Error en IA", details: String(err?.message || err) });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Backend escuchando en http://localhost:${port}`);
});
