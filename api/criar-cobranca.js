const CATALOG = {
  1: { name: "Placa de vídeo Radeon RX 7600", price: 1289.33 },
  2: { name: "iPhone 16", price: 3230.00 },
  3: { name: "Geladeira Midea Frost Free Duplex Inox 394L", price: 1499.00 },
  4: { name: "Micro-ondas Brastemp 32L Inox Espelhado com Grill", price: 786.09 },
  5: { name: "Fone Bluetooth JBL Live Beam 3", price: 129.90 },
  6: { name: "Smartwatch", price: 199.90 },
  7: { name: "Cadeira gamer", price: 699.90 },
  8: { name: "Liquidificador Oster", price: 179.90 }
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ success: false, error: "Método não permitido." });
  }

  const apiKey = process.env.VELANI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      success: false,
      error: "Variável VELANI_API_KEY não configurada na Vercel."
    });
  }

  try {
    const { items, customer } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: "Sacola vazia." });
    }
    if (!customer || typeof customer.name !== "string" || customer.name.trim().length < 2) {
      return res.status(400).json({ success: false, error: "Informe o nome completo." });
    }

    const grouped = new Map();
    for (const rawId of items) {
      const id = Number(rawId);
      if (!Number.isInteger(id) || !CATALOG[id]) {
        return res.status(400).json({ success: false, error: "Produto inválido na sacola." });
      }
      grouped.set(id, (grouped.get(id) || 0) + 1);
    }

    const velaniItems = [];
    let totalCents = 0;
    for (const [id, quantity] of grouped.entries()) {
      const product = CATALOG[id];
      const unitPrice = Math.round(product.price * 100);
      totalCents += unitPrice * quantity;
      velaniItems.push({ title: product.name, unitPrice, quantity });
    }

    // A documentação atual da Velani define o mínimo de cada cobrança PIX em R$ 5,00.
    if (totalCents < 500) {
      return res.status(400).json({
        success: false,
        error: "O valor mínimo para uma cobrança Pix é R$ 5,00."
      });
    }

    const docDigits = customer.cpf ? String(customer.cpf).replace(/\\D/g, "") : "";
    const phoneDigits = customer.phone ? String(customer.phone).replace(/\\D/g, "") : "";
    const externalId = `vinci-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const payload = {
      paymentMethod: "pix",
      amount: totalCents,
      customer: {
        name: customer.name.trim(),
        ...(customer.email ? { email: String(customer.email).trim() } : {}),
        ...(phoneDigits ? { phone: phoneDigits } : {}),
        ...(docDigits ? { document: { type: "cpf", number: docDigits } } : {})
      },
      items: velaniItems,
      externalId
    };

    const response = await fetch(
      "https://api.velanipagamentos.com.br/api/v1/api-gateway/v1/transactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey
        },
        body: JSON.stringify(payload)
      }
    );

    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.success !== true || !data.data) {
      return res.status(response.status || 502).json({
        success: false,
        error: data.message || data.error || "A Velani não conseguiu criar a cobrança.",
        details: data
      });
    }

    // O QR Code e o status são retornados ao navegador; a chave secreta nunca sai do servidor.
    return res.status(200).json({ success: true, data: data.data });
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: "Erro interno ao criar cobrança.",
      message: err.message
    });
  }
}