import { analyzeJobDescription } from '../services/aiService.js'

export async function analyzeController(req, res) {
  const { text } = req.body

  if (!text || text.trim().length === 0) {
    return res.status(400).json({
      error: 'input_required',
      message: 'Job description text is required.'
    })
  }

  if (text.length > 3000) {
    return res.status(400).json({
      error: 'input_too_long',
      limit: 3000,
      received: text.length
    })
  }

  const analysis = await analyzeJobDescription(text, req.user.id)

  if (analysis?.fallback === true) {
    return res.status(503).json(analysis)
  }

  res.status(200).json({
    success: true,
    analysis,
    characterCount: text.length
  })
}
