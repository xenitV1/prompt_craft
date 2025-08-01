import { NextRequest, NextResponse } from 'next/server'

type OutputFormat = 'json' | 'yaml' | 'markdown'
type DetailLevel = 'minimal' | 'standard' | 'detailed' | 'comprehensive'

interface StructureField {
  name: string
  type: 'string' | 'number' | 'boolean' | 'object' | 'array'
  description?: string
  required?: boolean
  children?: StructureField[]
}

interface GeneratePromptRequest {
  request: string
  format: OutputFormat
  structure: StructureField[]
  detailLevel: DetailLevel
}

const getDetailLevelInstructions = (level: DetailLevel): string => {
  switch (level) {
    case 'minimal':
      return 'Provide only the essential information. Keep it concise and to the point.'
    case 'standard':
      return 'Provide balanced detail with key information and some examples where helpful.'
    case 'detailed':
      return 'Provide comprehensive information with multiple examples, explanations, and thorough coverage of all aspects.'
    case 'comprehensive':
      return 'Provide exhaustive detail with extensive examples, edge cases, best practices, and complete coverage of all possible scenarios.'
    default:
      return 'Provide balanced detail with key information.'
  }
}

const generateStructureFromFields = (fields: StructureField[], depth = 0): string => {
  const indent = '  '.repeat(depth)
  let result = ''
  
  for (const field of fields) {
    result += `${indent}"${field.name}": {\n`
    result += `${indent}  "type": "${field.type}",\n`
    if (field.description) {
      result += `${indent}  "description": "${field.description}",\n`
    }
    if (field.required) {
      result += `${indent}  "required": true,\n`
    }
    if (field.children && field.children.length > 0) {
      result += `${indent}  "structure": {\n`
      result += generateStructureFromFields(field.children, depth + 2)
      result += `${indent}  }\n`
    }
    result += `${indent}},\n`
  }
  
  return result
}

const createPromptTemplate = (userRequest: string, structure: StructureField[], format: OutputFormat, detailLevel: DetailLevel): string => {
  const detailInstructions = getDetailLevelInstructions(detailLevel)
  
  // Build the exact structure template that AI should fill
  const buildStructureTemplate = (fields: StructureField[], indent = 2): string => {
    let template = ''
    for (const field of fields) {
      const spaces = ' '.repeat(indent)
      template += `${spaces}"${field.name}": {\n`
      template += `${spaces}  "type": "${field.type}",\n`
      
      if (field.description) {
        template += `${spaces}  "description": "FILL_THIS_WITH_DETAILED_DESCRIPTION",\n`
      }
      
      if (field.required) {
        template += `${spaces}  "required": true,\n`
      }
      
      if (field.children && field.children.length > 0) {
        template += `${spaces}  "structure": {\n`
        template += buildStructureTemplate(field.children, indent + 4)
        template += `${spaces}  }\n`
      }
      
      template += `${spaces}},\n`
    }
    return template
  }

  const structureTemplate = buildStructureTemplate(structure)

  // Different prompt templates for different formats
  if (format === 'markdown') {
    return `You are an expert prompt engineer and AI system architect. Your task is to create a comprehensive, well-structured AI prompt based on the user's requirements.

**User's Request:** "${userRequest}"

**Required Structure:**
You MUST generate content for the following fields. Fill in ALL fields with appropriate content:

${structure.map(field => `- **${field.name}**: ${field.description || 'No description provided'}`).join('\n')}

**Detail Level:** ${detailLevel.toUpperCase()}
${detailInstructions}

**Critical Instructions:**
1. You MUST fill in EVERY field above with appropriate content
2. For each field, provide comprehensive, detailed explanations relevant to the user's request
3. Ensure ALL content is directly relevant to the user's specific request
4. Make the prompt comprehensive and effective for AI interactions
5. Include practical examples, constraints, and best practices where appropriate
6. For technical projects, include specific technologies, methodologies, and implementation details
7. For creative projects, include style guidelines, artistic direction, and creative constraints
8. DO NOT leave any fields empty or with placeholder text

**Quality Requirements:**
- The prompt should be clear, specific, and actionable
- Include necessary context and background information
- Define expected outputs and formats clearly
- Provide relevant constraints and requirements
- Include practical examples where helpful for clarity
- Optimize for getting the best possible AI responses
- Ensure all content is directly relevant to the user's request
- Fill in ALL fields completely - no empty or placeholder content

**CRITICAL:** Generate content for each field in a clear, structured format. Do not use JSON syntax - use natural language with clear headings and bullet points.`
  } else {
    // JSON and YAML formats use the original template
    return `You are an expert prompt engineer and AI system architect. Your task is to create a comprehensive, well-structured AI prompt based on the user's requirements.

**User's Request:** "${userRequest}"

**Required JSON Structure:**
You MUST generate a complete JSON object that EXACTLY matches this structure. Fill in ALL fields with appropriate content:

{
${structureTemplate}}

**Detail Level:** ${detailLevel.toUpperCase()}
${detailInstructions}

**Critical Instructions:**
1. You MUST fill in EVERY field in the structure above with appropriate content
2. Replace "FILL_THIS_WITH_DETAILED_DESCRIPTION" with actual detailed descriptions
3. For "description" fields, provide comprehensive, detailed explanations relevant to the user's request
4. For nested objects, provide detailed sub-structures with relevant information
5. Ensure ALL content is directly relevant to the user's specific request
6. Make the prompt comprehensive and effective for AI interactions
7. Include practical examples, constraints, and best practices where appropriate
8. For technical projects, include specific technologies, methodologies, and implementation details
9. For creative projects, include style guidelines, artistic direction, and creative constraints
10. DO NOT leave any fields empty or with placeholder text
11. DO NOT add any fields that are not in the structure above
12. DO NOT modify the structure - use exactly what is provided

**Quality Requirements:**
- The prompt should be clear, specific, and actionable
- Include necessary context and background information
- Define expected outputs and formats clearly
- Provide relevant constraints and requirements
- Include practical examples where helpful for clarity
- Optimize for getting the best possible AI responses
- Ensure all content is directly relevant to the user's request
- Fill in ALL fields completely - no empty or placeholder content

**CRITICAL:** You must output ONLY the JSON object that matches the structure above. Do not add any wrapper text, explanations, or additional fields. The output should be a valid JSON object that can be parsed directly.`
  }
}

const formatOutput = (content: string, format: OutputFormat, structure: StructureField[], detailLevel: DetailLevel): string => {
  const timestamp = new Date().toISOString()
  
  switch (format) {
    case 'json':
      // Return the content directly as JSON, since it should already be in the correct structure
      try {
        // Try to parse the content as JSON to validate it
        const parsedContent = JSON.parse(content)
        // Return the parsed content directly, not wrapped in additional structure
        return JSON.stringify(parsedContent, null, 2)
      } catch (error) {
        console.error('Error parsing JSON content:', error)
        // If content is not valid JSON, return error
        throw new Error('Generated content is not valid JSON format')
      }
    
    case 'yaml':
      try {
        const parsedContent = JSON.parse(content)
        
        // Convert JSON to proper YAML format
        const convertToYaml = (obj: any, indent = 0): string => {
          let result = ''
          const spaces = '  '.repeat(indent)
          
          for (const [key, value] of Object.entries(obj)) {
            if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
              result += `${spaces}${key}:\n`
              result += convertToYaml(value, indent + 1)
            } else if (Array.isArray(value)) {
              result += `${spaces}${key}:\n`
              value.forEach((item, index) => {
                result += `${spaces}  - ${item}\n`
              })
            } else {
              result += `${spaces}${key}: ${value}\n`
            }
          }
          
          return result
        }
        
        return convertToYaml(parsedContent)
      } catch (error) {
        return `title: Generated AI Prompt
detail_level: ${detailLevel}
structure:
  ${structure.map(field => `  ${field.name}: ${field.type}`).join('\n  ')}
prompt: |
  ${content.split('\n').map(line => '  ' + line).join('\n')}
generated_at: ${timestamp}
format: yaml`
      }
    
    case 'markdown':
      // For markdown format, the content is already in markdown format
      let markdownContent = `# Generated AI Prompt\n\n`
      markdownContent += `**Generated at:** ${timestamp}\n`
      markdownContent += `**Detail Level:** ${detailLevel}\n\n`
      markdownContent += content
      markdownContent += `\n---\n\n*This prompt was generated by PromptCraft with custom structure and detail level specifications.*`
      return markdownContent
    
    default:
      return content
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: GeneratePromptRequest = await request.json()
    const { request: userRequest, format, structure, detailLevel } = body

    if (!userRequest || !format || !structure || !detailLevel) {
      return NextResponse.json(
        { error: 'Missing required fields: request, format, structure, and detailLevel' },
        { status: 400 }
      )
    }

    if (!['json', 'yaml', 'markdown'].includes(format)) {
      return NextResponse.json(
        { error: 'Invalid format. Must be json, yaml, or markdown' },
        { status: 400 }
      )
    }

    if (!['minimal', 'standard', 'detailed', 'comprehensive'].includes(detailLevel)) {
      return NextResponse.json(
        { error: 'Invalid detail level. Must be minimal, standard, detailed, or comprehensive' },
        { status: 400 }
      )
    }

    if (!Array.isArray(structure) || structure.length === 0) {
      return NextResponse.json(
        { error: 'Structure must be a non-empty array of fields' },
        { status: 400 }
      )
    }

    // Generate the prompt template
    const promptTemplate = createPromptTemplate(userRequest, structure, format, detailLevel)
    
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
                  text: promptTemplate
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
    let generatedContent = geminiData.candidates?.[0]?.content?.parts?.[0]?.text

    if (!generatedContent) {
      throw new Error('No content generated from Gemini API')
    }

    // Clean up the generated content
    generatedContent = generatedContent.trim()
    
    // Remove any markdown code blocks if present
    if (generatedContent.startsWith('```json')) {
      generatedContent = generatedContent.replace(/^```json\n/, '').replace(/\n```$/, '')
    } else if (generatedContent.startsWith('```')) {
      generatedContent = generatedContent.replace(/^```\n/, '').replace(/\n```$/, '')
    }
    
    // For JSON and YAML formats, validate JSON
    if (format === 'json' || format === 'yaml') {
      try {
        JSON.parse(generatedContent)
      } catch (error) {
        console.error('Generated content is not valid JSON:', generatedContent)
        throw new Error('Generated content is not valid JSON format')
      }
    }

    // Format the output according to the selected format
    const formattedPrompt = formatOutput(generatedContent, format, structure, detailLevel)

    // For JSON format, return the formatted content directly
    if (format === 'json') {
      try {
        const parsedContent = JSON.parse(formattedPrompt)
        return NextResponse.json(parsedContent)
      } catch (error) {
        return NextResponse.json({
          prompt: formattedPrompt,
          format: format,
          structure: structure,
          detailLevel: detailLevel,
          timestamp: new Date().toISOString()
        })
      }
    }

    // For YAML and Markdown formats, return as text with proper headers
    const contentType = format === 'markdown' ? 'text/markdown' : 'text/yaml'
    return new NextResponse(formattedPrompt, {
      headers: {
        'Content-Type': contentType,
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      }
    })

  } catch (error) {
    console.error('Error generating prompt:', error)
    
    return NextResponse.json(
      { 
        error: 'Failed to generate prompt',
        details: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    )
  }
}