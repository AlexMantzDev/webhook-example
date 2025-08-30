import crypto from "crypto";
import dotenv from "dotenv";
dotenv.config();

const SECRET = process.env.WEBHOOK_SECRET_BASE64;
console.log("Using webhook secret:", SECRET);

export const userCreated = async (req, res) => {
  console.log("Headers:", req.headers);
  const id = req.headers["x-webhook-id"];
  const event = req.headers["x-webhook-event"];
  const sig = req.headers["x-webhook-signature"];
  const timestamp = req.headers["x-webhook-timestamp"];
  const deliveryId = req.headers["x-webhook-delivery"];
  const body = JSON.stringify(req.body);

  try {
    const [alg, hex] = sig.split("=");
    const expected = crypto
      .createHmac("sha256", Buffer.from(SECRET, "base64"))
      .update(`${timestamp}.${deliveryId}.${body}`)
      .digest("hex");

    const valid = crypto.timingSafeEqual(
      Buffer.from(hex || "", "hex"),
      Buffer.from(expected, "hex")
    );
    console.log("Valid signature? ", valid, "event: ", event);
    if (!valid) return res.status(401).json({ error: "Invalid signature" });
    console.log("Received event:", event, "with body:", req.body);
    return res.status(204).send();
  } catch (error) {
    console.error("Error processing webhook:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
