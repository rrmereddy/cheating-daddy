const TEXT_RESPONSE_MODELS = Object.freeze({
    'gemini-3.5-flash': 'google',
    'gemma-4-26b-a4b-it': 'gemma',
    'qwen/qwen3-32b': 'groq',
    'openai/gpt-oss-120b': 'groq',
    'openai/gpt-oss-20b': 'groq',
    'moonshotai/kimi-k2-instruct': 'groq',
});

const DEFAULT_TEXT_RESPONSE_MODEL = 'gemini-3.5-flash';

function getTextResponseProvider(model) {
    const provider = TEXT_RESPONSE_MODELS[model];
    if (!provider) throw new TypeError('Unsupported text response model');
    return provider;
}

module.exports = {
    DEFAULT_TEXT_RESPONSE_MODEL,
    TEXT_RESPONSE_MODELS,
    getTextResponseProvider,
};
