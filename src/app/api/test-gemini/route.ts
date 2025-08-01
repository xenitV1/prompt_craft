import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  try {
    // Test the Gemini API with a simple prompt using direct API call
    const geminiApiKey = process.env.GEMINI_API_KEY || 'AIzaSyC8WDFydu6_pT0N8yckJdKyebJN4rcFjX8'
    
    const testPrompt = "Explain how AI works in a few words"
    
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
                  text: testPrompt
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
      success: true,
      testPrompt: testPrompt,
      response: text,
      model: 'gemini-2.0-flash',
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Error testing Gemini API:', error)
    
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to test Gemini API',
        details: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}