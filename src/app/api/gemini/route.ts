import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json()

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      )
    }

    // Call Gemini API directly using the format from the documentation
    const geminiApiKey = process.env.GEMINI_API_KEY
    
    if (!geminiApiKey) {
      return NextResponse.json(
        { error: 'Gemini API key is not configured. Please set GEMINI_API_KEY in your environment variables.' },
        { status: 500 }
      )
    }
    
    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt
                }
              ]
            }
          ]
        })
      }
    )

    if (!geminiResponse.ok) {
      const errorData = await geminiResponse.text()
      console.error('Gemini API error:', errorData)
      throw new Error(`Gemini API error: ${geminiResponse.status} ${geminiResponse.statusText}`)
    }

    const geminiData = await geminiResponse.json()
    
    // Extract the generated content from Gemini response
    const text = geminiData.candidates?.[0]?.content?.parts?.[0]?.text

    if (!text) {
      throw new Error('No content generated from Gemini API')
    }

    return NextResponse.json({
      response: text,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Error calling Gemini API:', error)
    
    return NextResponse.json(
      { 
        error: 'Failed to generate content with Gemini',
        details: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Gemini API is running',
    model: 'gemini-2.0-flash',
    apiKey: process.env.GEMINI_API_KEY ? 'Configured' : 'Not configured',
    timestamp: new Date().toISOString()
  })
}