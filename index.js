require('dotenv').config();
const express = require('express');
const { GoogleGenerativeAI } = require("@google/generative-ai");
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static('.'));

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'index.html')));

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.post('/perguntar', async (req, res) => {
    const { prompt, modelo } = req.body;

    try {
        // Fixed valid models for Gemini API (no more 404 JSON error)
        const modelMap = {
            "1.5-flash": "gemini-pro",
            "1.5-pro": "gemini-1.5-pro",
            "2.0-flash": "gemini-pro",
            "3.0-alpha": "gemini-pro"
        };

        const modelName = modelMap[modelo] || "gemini-pro";
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(prompt);
        const response = await result.response;
        
        res.json({ text: response.text() });
    } catch (error) {
        console.error('Gemini Error:', error);
        res.status(500).json({ error: error.message || 'Erro interno da IA' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server on http://localhost:${PORT}`));

