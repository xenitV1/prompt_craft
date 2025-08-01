'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Loader2, Wand2, Copy, Download, Star, StarOff, History, Plus, Trash2, Save, FileText, Settings, Sparkles, Zap, Brain, CircuitBoard, Layers, Palette, Heart, HeartOff, X } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

type OutputFormat = 'json' | 'yaml' | 'markdown'
type DetailLevel = 'minimal' | 'standard' | 'detailed' | 'comprehensive'
type TemplateType = 'software' | 'video' | 'general' | 'custom'

interface StructureField {
  name: string
  type: 'string' | 'number' | 'boolean' | 'object' | 'array'
  description?: string
  required?: boolean
  children?: StructureField[]
}

interface Template {
  id: string
  name: string
  type: TemplateType
  structure: StructureField[]
  description: string
}

interface GeneratedPrompt {
  id: string
  content: string
  format: OutputFormat
  structure: StructureField[]
  detailLevel: DetailLevel
  timestamp: Date
  rating?: number
  isFavorite?: boolean
  userRequest?: string
}

const predefinedTemplates: Template[] = [
  {
    id: 'software',
    name: 'Software Development',
    type: 'software',
    description: 'Technical project specifications and development prompts',
    structure: [
      {
        name: 'role',
        type: 'string',
        description: 'AI role or expertise',
        required: true
      },
      {
        name: 'project',
        type: 'object',
        required: true,
        children: [
          { name: 'name', type: 'string', description: 'Project name', required: true },
          { name: 'description', type: 'string', description: 'Project overview', required: true },
          { name: 'primary_goal', type: 'string', description: 'Main objective', required: true }
        ]
      },
      {
        name: 'technical_requirements',
        type: 'object',
        children: [
          { name: 'frontend', type: 'object', description: 'Frontend specifications' },
          { name: 'backend', type: 'object', description: 'Backend specifications' }
        ]
      },
      {
        name: 'core_features',
        type: 'object',
        description: 'Main functionality'
      },
      {
        name: 'development_phases',
        type: 'object',
        description: 'Project timeline and phases'
      }
    ]
  },
  {
    id: 'video',
    name: 'Video Generation',
    type: 'video',
    description: 'Video generation and visual content prompts',
    structure: [
      {
        name: 'model',
        type: 'string',
        description: 'AI model for video generation',
        required: true
      },
      {
        name: 'duration',
        type: 'number',
        description: 'Video duration in seconds',
        required: true
      },
      {
        name: 'shot',
        type: 'object',
        required: true,
        children: [
          { name: 'aspect_ratio', type: 'string', description: 'Video aspect ratio', required: true },
          { name: 'composition', type: 'string', description: 'Shot composition', required: true },
          { name: 'camera_motion', type: 'string', description: 'Camera movement', required: true }
        ]
      },
      {
        name: 'subject',
        type: 'object',
        children: [
          { name: 'description', type: 'string', description: 'Subject description' },
          { name: 'wardrobe', type: 'string', description: 'Clothing and appearance' },
          { name: 'action', type: 'string', description: 'Subject actions' }
        ]
      },
      {
        name: 'cinematography',
        type: 'object',
        description: 'Visual style and camera work'
      },
      {
        name: 'audio',
        type: 'object',
        description: 'Sound and music requirements'
      }
    ]
  },
  {
    id: 'general',
    name: 'General Purpose',
    type: 'general',
    description: 'Flexible structure for any type of prompt',
    structure: [
      {
        name: 'context',
        type: 'string',
        description: 'Background and context',
        required: true
      },
      {
        name: 'task',
        type: 'string',
        description: 'What needs to be accomplished',
        required: true
      },
      {
        name: 'requirements',
        type: 'object',
        description: 'Specific requirements and constraints'
      },
      {
        name: 'output_format',
        type: 'string',
        description: 'Expected output format'
      }
    ]
  }
]

export default function Home() {
  const [userRequest, setUserRequest] = useState('')
  const [selectedFormat, setSelectedFormat] = useState<OutputFormat>('json')
  const [detailLevel, setDetailLevel] = useState<DetailLevel>('standard')
  const [selectedTemplate, setSelectedTemplate] = useState<string>('general')
  const [customStructure, setCustomStructure] = useState<StructureField[]>([])
  const [generatedPrompt, setGeneratedPrompt] = useState<GeneratedPrompt | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [promptHistory, setPromptHistory] = useState<GeneratedPrompt[]>([])
  const [currentStep, setCurrentStep] = useState(1)
  const [newFieldName, setNewFieldName] = useState('')
  const [newFieldType, setNewFieldType] = useState<StructureField['type']>('string')
  const [savedTemplates, setSavedTemplates] = useState<Template[]>([])
  const [favoritePrompts, setFavoritePrompts] = useState<GeneratedPrompt[]>([])
  const [showFavorites, setShowFavorites] = useState(false)
  const [isClient, setIsClient] = useState(false)
  const { toast } = useToast()

  // Handle client-side only operations
  useEffect(() => {
    setIsClient(true)
    
    // Load saved data from localStorage
    const savedHistory = localStorage.getItem('promptcraft-history')
    const savedTemplatesData = localStorage.getItem('promptcraft-templates')
    const savedFavorites = localStorage.getItem('promptcraft-favorites')
    
    if (savedHistory) {
      try {
        const parsed = JSON.parse(savedHistory)
        setPromptHistory(parsed.map((item: any) => ({
          ...item,
          timestamp: new Date(item.timestamp)
        })))
      } catch (error) {
        console.error('Failed to load prompt history:', error)
      }
    }
    
    if (savedTemplatesData) {
      try {
        setSavedTemplates(JSON.parse(savedTemplatesData))
      } catch (error) {
        console.error('Failed to load saved templates:', error)
      }
    }
    
    if (savedFavorites) {
      try {
        const parsed = JSON.parse(savedFavorites)
        setFavoritePrompts(parsed.map((item: any) => ({
          ...item,
          timestamp: new Date(item.timestamp)
        })))
      } catch (error) {
        console.error('Failed to load favorite prompts:', error)
      }
    }
  }, [])

  // Save data to localStorage
  useEffect(() => {
    if (isClient && promptHistory.length > 0) {
      localStorage.setItem('promptcraft-history', JSON.stringify(promptHistory))
    }
  }, [promptHistory, isClient])

  useEffect(() => {
    if (isClient) {
      localStorage.setItem('promptcraft-templates', JSON.stringify(savedTemplates))
    }
  }, [savedTemplates, isClient])

  useEffect(() => {
    if (isClient && favoritePrompts.length > 0) {
      localStorage.setItem('promptcraft-favorites', JSON.stringify(favoritePrompts))
    }
  }, [favoritePrompts, isClient])

  const getCurrentStructure = (): StructureField[] => {
    if (selectedTemplate === 'custom') {
      return customStructure
    }
    const template = [...predefinedTemplates, ...savedTemplates].find(t => t.id === selectedTemplate)
    return template?.structure || []
  }

  const addCustomField = () => {
    if (!newFieldName.trim()) return
    
    const newField: StructureField = {
      name: newFieldName,
      type: newFieldType,
      required: false
    }
    
    setCustomStructure(prev => [...prev, newField])
    setNewFieldName('')
    toast({
      title: "Field Added",
      description: `"${newFieldName}" has been added to your custom structure.`
    })
  }

  const removeCustomField = (index: number) => {
    setCustomStructure(prev => prev.filter((_, i) => i !== index))
    toast({
      title: "Field Removed",
      description: "Field has been removed from your custom structure."
    })
  }

  const saveCustomTemplate = () => {
    if (customStructure.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one field to your template.",
        variant: "destructive"
      })
      return
    }

    const templateName = prompt('Enter a name for your custom template:')
    if (!templateName) return

    const newTemplate: Template = {
      id: `custom_${Date.now()}`,
      name: templateName,
      type: 'custom',
      description: `Custom template: ${templateName}`,
      structure: customStructure
    }

    setSavedTemplates(prev => [...prev, newTemplate])
    toast({
      title: "Template Saved",
      description: `"${templateName}" has been saved to your templates.`
    })
  }

  const handleGeneratePrompt = async () => {
    if (!userRequest.trim()) {
      toast({
        title: "Error",
        description: "Please enter your request first.",
        variant: "destructive"
      })
      return
    }

    const structure = getCurrentStructure()
    if (structure.length === 0) {
      toast({
        title: "Error",
        description: "Please define a structure for your prompt.",
        variant: "destructive"
      })
      return
    }

    setIsGenerating(true)
    try {
      const response = await fetch('/api/generate-prompt', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          request: userRequest,
          format: selectedFormat,
          structure: structure,
          detailLevel: detailLevel
        })
      })

      if (!response.ok) {
        throw new Error('Failed to generate prompt')
      }

      let promptContent: string
      
      // Handle different response formats
      if (selectedFormat === 'json') {
        const data = await response.json()
        
        // Check if API returned an error
        if (data.error) {
          throw new Error(data.details || data.error || 'Failed to generate prompt')
        }
        
        // For JSON format, the response is the actual prompt content
        promptContent = typeof data === 'string' ? data : JSON.stringify(data, null, 2)
      } else {
        // For YAML and Markdown, response is plain text
        promptContent = await response.text()
      }
      
      if (!promptContent) {
        throw new Error('No prompt content received from API')
      }
      
      const newPrompt: GeneratedPrompt = {
        id: Date.now().toString(),
        content: promptContent,
        format: selectedFormat,
        structure: structure,
        detailLevel: detailLevel,
        timestamp: new Date(),
        userRequest: userRequest
      }

      setGeneratedPrompt(newPrompt)
      setPromptHistory(prev => [newPrompt, ...prev.slice(0, 9)])
      
      toast({
        title: "Success",
        description: "Prompt generated successfully!"
      })
    } catch (error) {
      console.error('Generation error:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to generate prompt. Please try again.'
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const handleCopyToClipboard = async () => {
    if (generatedPrompt) {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(generatedPrompt.content)
          toast({
            title: "Copied",
            description: "Prompt copied to clipboard!"
          })
        } else {
          // Fallback for older browsers or non-secure contexts
          const textArea = document.createElement('textarea')
          textArea.value = generatedPrompt.content
          textArea.style.position = 'fixed'
          textArea.style.left = '-999999px'
          textArea.style.top = '-999999px'
          document.body.appendChild(textArea)
          textArea.focus()
          textArea.select()
          
          try {
            document.execCommand('copy')
            toast({
              title: "Copied",
              description: "Prompt copied to clipboard!"
            })
          } catch (err) {
            console.error('Failed to copy to clipboard:', err)
            toast({
              title: "Copy Failed",
              description: "Failed to copy to clipboard. Please copy manually.",
              variant: "destructive"
            })
          }
          
          document.body.removeChild(textArea)
        }
      } catch (error) {
        console.error('Clipboard error:', error)
        toast({
          title: "Copy Failed",
          description: "Failed to copy to clipboard. Please copy manually.",
          variant: "destructive"
        })
      }
    }
  }

  const handleDownloadPrompt = () => {
    if (generatedPrompt) {
      const blob = new Blob([generatedPrompt.content], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `prompt-${generatedPrompt.id}.${generatedPrompt.format}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      
      toast({
        title: "Downloaded",
        description: "Prompt downloaded successfully!"
      })
    }
  }

  const handleRatePrompt = (rating: number) => {
    if (generatedPrompt) {
      const updatedPrompt = { ...generatedPrompt, rating }
      setGeneratedPrompt(updatedPrompt)
      setPromptHistory(prev => 
        prev.map(p => p.id === generatedPrompt.id ? updatedPrompt : p)
      )
      
      toast({
        title: "Rated",
        description: `Thank you for rating this prompt!`
      })
    }
  }

  const handleToggleFavorite = (prompt: GeneratedPrompt) => {
    const isFavorite = prompt.isFavorite || favoritePrompts.some(f => f.id === prompt.id)
    
    if (isFavorite) {
      // Remove from favorites
      setFavoritePrompts(prev => prev.filter(f => f.id !== prompt.id))
      setPromptHistory(prev => prev.map(p => p.id === prompt.id ? { ...p, isFavorite: false } : p))
      if (generatedPrompt?.id === prompt.id) {
        setGeneratedPrompt({ ...generatedPrompt, isFavorite: false })
      }
      
      toast({
        title: "Removed from Favorites",
        description: "Prompt removed from favorites."
      })
    } else {
      // Add to favorites
      const promptWithFavorite = { ...prompt, isFavorite: true }
      setFavoritePrompts(prev => [...prev, promptWithFavorite])
      setPromptHistory(prev => prev.map(p => p.id === prompt.id ? { ...p, isFavorite: true } : p))
      if (generatedPrompt?.id === prompt.id) {
        setGeneratedPrompt({ ...generatedPrompt, isFavorite: true })
      }
      
      toast({
        title: "Added to Favorites",
        description: "Prompt added to favorites!"
      })
    }
  }

  const handleClearHistory = () => {
    setPromptHistory([])
    toast({
      title: "History Cleared",
      description: "All recent prompts have been cleared."
    })
  }

  const handleLoadPrompt = (prompt: GeneratedPrompt) => {
    setGeneratedPrompt(prompt)
    toast({
      title: "Prompt Loaded",
      description: "Prompt has been loaded successfully."
    })
  }

  const formatLabel = (format: OutputFormat) => {
    switch (format) {
      case 'json': return 'JSON'
      case 'yaml': return 'YAML'
      case 'markdown': return 'Markdown'
      default: return format
    }
  }

  const detailLevelLabel = (level: DetailLevel) => {
    switch (level) {
      case 'minimal': return 'Minimal - Basic structure only'
      case 'standard': return 'Standard - Balanced detail'
      case 'detailed': return 'Detailed - Comprehensive with examples'
      case 'comprehensive': return 'Comprehensive - Full detailed structure'
      default: return level
    }
  }

  const renderStructureField = (field: StructureField, depth = 0) => {
    const indent = '  '.repeat(depth)
    return (
      <div key={field.name} className={`ml-${depth * 4}`}>
        <div className="flex items-center gap-2 py-1">
          <code className="text-sm bg-slate-800/50 border border-purple-900/30 px-2 py-1 rounded text-purple-100">
            {indent}"{field.name}": "{field.type}"
          </code>
          {field.required && <Badge variant="destructive" className="text-xs">required</Badge>}
          {field.description && (
            <span className="text-xs text-purple-300">
              {field.description}
            </span>
          )}
        </div>
        {field.children && field.children.map(child => renderStructureField(child, depth + 1))}
      </div>
    )
  }

  const allTemplates = [...predefinedTemplates, ...savedTemplates]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-20 w-72 h-72 bg-purple-600 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
        <div className="absolute top-40 right-20 w-72 h-72 bg-indigo-600 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
        <div className="absolute bottom-20 left-1/2 w-72 h-72 bg-violet-600 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse"></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-4 mb-6">
            {/* PromptCraft Logo */}
            <div className="relative">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl flex items-center justify-center promptcraft-glow">
                <Brain className="w-8 h-8 text-white" />
              </div>
              <div className="absolute -top-2 -right-2 w-6 h-6 bg-gradient-to-br from-pink-500 to-purple-500 rounded-full flex items-center justify-center">
                <Sparkles className="w-3 h-3 text-white" />
              </div>
            </div>
            <h1 className="text-5xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-400 bg-clip-text text-transparent">
              PromptCraft
            </h1>
          </div>
          <p className="text-xl text-purple-200 max-w-2xl mx-auto leading-relaxed">
            Advanced AI prompt generation with custom structures, templates, and intelligent detail levels
          </p>
        </div>

        {/* Step Navigation */}
        <div className="flex justify-center mb-12">
          <div className="flex items-center gap-4 bg-slate-800/50 backdrop-blur-sm rounded-2xl p-6 promptcraft-card">
            {[1, 2, 3, 4].map((step) => (
              <div key={step} className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                  currentStep >= step 
                    ? 'bg-gradient-to-br from-purple-600 to-indigo-600 text-white promptcraft-glow' 
                    : 'bg-slate-700 text-slate-400'
                }`}>
                  {step}
                </div>
                <span className={`text-sm font-medium transition-all duration-300 ${
                  currentStep >= step 
                    ? 'text-purple-300' 
                    : 'text-slate-500'
                }`}>
                  {step === 1 ? 'Request' : step === 2 ? 'Structure' : step === 3 ? 'Details' : 'Generate'}
                </span>
                {step < 4 && <div className="w-12 h-0.5 bg-gradient-to-r from-purple-600/50 to-indigo-600/50"></div>}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Configuration */}
          <div className="lg:col-span-2 space-y-6">
            {/* Step 1: User Request */}
            <Card className={`transition-all duration-300 ${
              currentStep !== 1 ? 'opacity-60 scale-95' : 'promptcraft-card'
            }`}>
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-purple-100">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center">
                    <FileText className="w-4 h-4 text-white" />
                  </div>
                  Step 1: Describe Your Request
                </CardTitle>
                <CardDescription className="text-purple-300">
                  What do you want the AI to help you with?
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  placeholder="e.g., I need help creating a comprehensive prompt for building a mobile app with specific technical requirements..."
                  value={userRequest}
                  onChange={(e) => setUserRequest(e.target.value)}
                  className="min-h-32 resize-none bg-slate-800/50 border-purple-900/50 text-purple-100 placeholder-purple-500 focus:border-purple-600"
                />
                <div className="flex justify-end mt-4">
                  <Button 
                    onClick={() => {
                      console.log('Next Step clicked, userRequest:', userRequest)
                      setCurrentStep(2)
                    }} 
                    disabled={!userRequest.trim()}
                    className="promptcraft-button text-white"
                  >
                    Next Step
                    <Zap className="w-4 h-4 ml-2" />
                  </Button>
                </div>
                {/* Debug info */}
                <div className="text-xs text-purple-400 mt-2">
                  Debug: userRequest length: {userRequest.length}, trimmed: {userRequest.trim().length}
                </div>
              </CardContent>
            </Card>

            {/* Step 2: Structure Definition */}
            <Card className={`transition-all duration-300 ${
              currentStep !== 2 ? 'opacity-60 scale-95' : 'promptcraft-card'
            }`}>
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-purple-100">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center">
                    <Layers className="w-4 h-4 text-white" />
                  </div>
                  Step 2: Define Structure
                </CardTitle>
                <CardDescription className="text-purple-300">
                  Choose a template or create a custom JSON structure
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-purple-200">Template Type</Label>
                  <Select value={selectedTemplate} onValueChange={setSelectedTemplate}>
                    <SelectTrigger className="bg-slate-800/50 border-purple-900/50 text-purple-100">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-purple-900/50">
                      {allTemplates.map(template => (
                        <SelectItem key={template.id} value={template.id} className="text-purple-100">
                          {template.name} - {template.description}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedTemplate === 'custom' && (
                  <div className="space-y-4 border border-purple-900/30 rounded-xl p-4 bg-slate-800/30">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-purple-200">Custom Structure Builder</h4>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={saveCustomTemplate}
                        disabled={customStructure.length === 0}
                        className="border-purple-600/50 text-purple-200 hover:bg-purple-600/20"
                      >
                        <Save className="w-4 h-4 mr-1" />
                        Save Template
                      </Button>
                    </div>
                    
                    <div className="flex gap-2">
                      <Input
                        placeholder="Field name"
                        value={newFieldName}
                        onChange={(e) => setNewFieldName(e.target.value)}
                        className="bg-slate-800/50 border-purple-900/50 text-purple-100 placeholder-purple-500"
                      />
                      <Select value={newFieldType} onValueChange={(value: StructureField['type']) => setNewFieldType(value)}>
                        <SelectTrigger className="w-32 bg-slate-800/50 border-purple-900/50 text-purple-100">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-800 border-purple-900/50">
                          <SelectItem value="string" className="text-purple-100">String</SelectItem>
                          <SelectItem value="number" className="text-purple-100">Number</SelectItem>
                          <SelectItem value="boolean" className="text-purple-100">Boolean</SelectItem>
                          <SelectItem value="object" className="text-purple-100">Object</SelectItem>
                          <SelectItem value="array" className="text-purple-100">Array</SelectItem>
                        </SelectContent>
                      </Select>
                      <Button onClick={addCustomField} size="sm" className="promptcraft-button text-white">
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>

                    {customStructure.length > 0 && (
                      <div className="space-y-2">
                        <Label className="text-purple-200">Custom Structure:</Label>
                        <div className="bg-slate-800/50 border border-purple-900/30 p-3 rounded-lg text-sm font-mono text-purple-100 max-h-40 overflow-y-auto">
                          {customStructure.map((field, index) => (
                            <div key={index} className="flex items-center justify-between py-1">
                              <code>"{field.name}": "{field.type}"</code>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeCustomField(index)}
                                className="h-6 w-6 p-0 text-purple-400 hover:text-purple-200"
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <Label className="text-purple-200">Selected Structure Preview:</Label>
                  <div className="bg-slate-800/50 border border-purple-900/30 p-4 rounded-lg text-sm font-mono text-purple-100 max-h-64 overflow-y-auto">
                    {getCurrentStructure().length > 0 ? (
                      getCurrentStructure().map(field => renderStructureField(field))
                    ) : (
                      <p className="text-purple-500">No structure defined</p>
                    )}
                  </div>
                </div>

                <div className="flex justify-between">
                  <Button 
                    variant="outline" 
                    onClick={() => setCurrentStep(1)}
                    size="sm"
                    className="border-purple-600/50 text-purple-200 hover:bg-purple-600/20"
                  >
                    Previous
                  </Button>
                  <Button 
                    onClick={() => setCurrentStep(3)} 
                    disabled={getCurrentStructure().length === 0}
                    className="promptcraft-button text-white"
                  >
                    Next Step
                    <Zap className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Step 3: Details */}
            <Card className={`transition-all duration-300 ${
              currentStep !== 3 ? 'opacity-60 scale-95' : 'promptcraft-card'
            }`}>
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-purple-100">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center">
                    <Palette className="w-4 h-4 text-white" />
                  </div>
                  Step 3: Configure Details
                </CardTitle>
                <CardDescription className="text-purple-300">
                  Set output format and detail level
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-purple-200">Output Format</Label>
                  <Select value={selectedFormat} onValueChange={(value: OutputFormat) => setSelectedFormat(value)}>
                    <SelectTrigger className="bg-slate-800/50 border-purple-900/50 text-purple-100">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-purple-900/50">
                      <SelectItem value="json" className="text-purple-100">JSON - Structured data format</SelectItem>
                      <SelectItem value="yaml" className="text-purple-100">YAML - Human-readable data format</SelectItem>
                      <SelectItem value="markdown" className="text-purple-100">Markdown - Document format</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="text-purple-200">Detail Level</Label>
                  <Select value={detailLevel} onValueChange={(value: DetailLevel) => setDetailLevel(value)}>
                    <SelectTrigger className="bg-slate-800/50 border-purple-900/50 text-purple-100">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-800 border-purple-900/50">
                      <SelectItem value="minimal" className="text-purple-100">Minimal - Basic structure only</SelectItem>
                      <SelectItem value="standard" className="text-purple-100">Standard - Balanced detail</SelectItem>
                      <SelectItem value="detailed" className="text-purple-100">Detailed - Comprehensive with examples</SelectItem>
                      <SelectItem value="comprehensive" className="text-purple-100">Comprehensive - Full detailed structure</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex justify-between">
                  <Button 
                    variant="outline" 
                    onClick={() => setCurrentStep(2)}
                    size="sm"
                    className="border-purple-600/50 text-purple-200 hover:bg-purple-600/20"
                  >
                    Previous
                  </Button>
                  <Button 
                    onClick={() => setCurrentStep(4)}
                    className="promptcraft-button text-white"
                  >
                    Next Step
                    <Zap className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Step 4: Generate */}
            <Card className={`transition-all duration-300 ${
              currentStep !== 4 ? 'opacity-60 scale-95' : 'promptcraft-card'
            }`}>
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-purple-100">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center">
                    <CircuitBoard className="w-4 h-4 text-white" />
                  </div>
                  Step 4: Generate Prompt
                </CardTitle>
                <CardDescription className="text-purple-300">
                  Review your configuration and generate the prompt
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <strong className="text-purple-200">Request:</strong>
                    <p className="text-purple-400">{userRequest ? `${userRequest.substring(0, 100)}...` : 'No request provided'}</p>
                  </div>
                  <div>
                    <strong className="text-purple-200">Template:</strong>
                    <p className="text-purple-400">
                      {allTemplates.find(t => t.id === selectedTemplate)?.name}
                    </p>
                  </div>
                  <div>
                    <strong className="text-purple-200">Format:</strong>
                    <p className="text-purple-400">{formatLabel(selectedFormat)}</p>
                  </div>
                  <div>
                    <strong className="text-purple-200">Detail Level:</strong>
                    <p className="text-purple-400">{detailLevelLabel(detailLevel)}</p>
                  </div>
                </div>

                <Button 
                  onClick={handleGeneratePrompt} 
                  disabled={isGenerating || !userRequest.trim()}
                  className="w-full promptcraft-button text-white text-lg py-4"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-5 h-5 mr-3" />
                      Generate Prompt
                    </>
                  )}
                </Button>

                <div className="flex justify-between">
                  <Button 
                    variant="outline" 
                    onClick={() => setCurrentStep(3)}
                    size="sm"
                    className="border-purple-600/50 text-purple-200 hover:bg-purple-600/20"
                  >
                    Previous
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setCurrentStep(1)}
                    size="sm"
                    className="border-purple-600/50 text-purple-200 hover:bg-purple-600/20"
                  >
                    Start Over
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Output Section */}
          <div className="space-y-6">
            <Card className="h-fit promptcraft-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-purple-100">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center">
                    <Copy className="w-4 h-4 text-white" />
                  </div>
                  Generated Prompt
                </CardTitle>
                <CardDescription className="text-purple-300">
                  Your structured prompt ready to use
                </CardDescription>
              </CardHeader>
              <CardContent>
                {generatedPrompt ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex gap-2">
                        <Badge variant="secondary" className="bg-purple-600/20 text-purple-200 border-purple-600/30">
                          {formatLabel(generatedPrompt.format)}
                        </Badge>
                        <Badge variant="outline" className="border-purple-600/30 text-purple-200">
                          {generatedPrompt.detailLevel}
                        </Badge>
                      </div>
                      <div className="flex gap-1">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={handleCopyToClipboard}
                          className="border-purple-600/50 text-purple-200 hover:bg-purple-600/20"
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={handleDownloadPrompt}
                          className="border-purple-600/50 text-purple-200 hover:bg-purple-600/20"
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleToggleFavorite(generatedPrompt)}
                          className={`border-purple-600/50 text-purple-200 hover:bg-purple-600/20 ${
                            generatedPrompt.isFavorite || favoritePrompts.some(f => f.id === generatedPrompt.id) 
                              ? 'text-red-500 border-red-500/50' 
                              : ''
                          }`}
                        >
                          {generatedPrompt.isFavorite || favoritePrompts.some(f => f.id === generatedPrompt.id) ? (
                            <Heart className="w-4 h-4 fill-red-500 text-red-500" />
                          ) : (
                            <HeartOff className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </div>

                    <Tabs defaultValue="preview" className="w-full">
                      <TabsList className="grid w-full grid-cols-2 bg-slate-800/50">
                        <TabsTrigger value="preview" className="text-purple-200">Preview</TabsTrigger>
                        <TabsTrigger value="edit" className="text-purple-200">Edit</TabsTrigger>
                      </TabsList>
                      <TabsContent value="preview" className="mt-4">
                        <pre className="bg-slate-800/50 border border-purple-900/30 p-4 rounded-lg text-sm overflow-auto max-h-96 text-purple-100">
                          {generatedPrompt.content}
                        </pre>
                      </TabsContent>
                      <TabsContent value="edit" className="mt-4">
                        <Textarea
                          value={generatedPrompt.content}
                          onChange={(e) => setGeneratedPrompt(prev => prev ? { ...prev, content: e.target.value } : null)}
                          className="min-h-64 font-mono text-sm bg-slate-800/50 border-purple-900/50 text-purple-100"
                        />
                      </TabsContent>
                    </Tabs>

                    <div className="flex items-center justify-between pt-4 border-t border-purple-900/30">
                      <span className="text-sm text-purple-300">
                        Rate this prompt:
                      </span>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Button
                            key={star}
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRatePrompt(star)}
                            className="p-1 text-purple-400 hover:text-purple-200"
                          >
                            {generatedPrompt.rating && generatedPrompt.rating >= star ? (
                              <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                            ) : (
                              <StarOff className="w-4 h-4" />
                            )}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 text-purple-500">
                    <div className="w-16 h-16 bg-gradient-to-br from-purple-600/20 to-indigo-600/20 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Wand2 className="w-8 h-8 text-purple-400" />
                    </div>
                    <p>Complete all steps to generate your prompt.</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Quick Navigation */}
            <Card className="promptcraft-card">
              <CardHeader>
                <CardTitle className="text-purple-100">Quick Navigation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {[1, 2, 3, 4].map(step => (
                  <Button
                    key={step}
                    variant={currentStep === step ? "default" : "ghost"}
                    className={`w-full justify-start ${
                      currentStep === step 
                        ? "promptcraft-button text-white" 
                        : "text-purple-300 hover:text-purple-200 hover:bg-purple-600/20"
                    }`}
                    onClick={() => setCurrentStep(step)}
                  >
                    <div className="w-6 h-6 bg-gradient-to-br from-purple-600 to-indigo-600 rounded flex items-center justify-center mr-3">
                      <span className="text-xs text-white font-bold">{step}</span>
                    </div>
                    {step === 1 ? 'Request' : step === 2 ? 'Structure' : step === 3 ? 'Details' : 'Generate'}
                  </Button>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* History Section */}
        {promptHistory.length > 0 && (
          <Card className="mt-8 promptcraft-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center">
                    <History className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-purple-100">Recent Prompts</CardTitle>
                    <CardDescription className="text-purple-300">
                      Your recently generated prompts
                    </CardDescription>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearHistory}
                  className="border-purple-600/50 text-purple-200 hover:bg-purple-600/20"
                >
                  <X className="w-4 h-4 mr-1" />
                  Clear All
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {promptHistory.map((prompt) => (
                  <Card key={prompt.id} className="cursor-pointer hover:shadow-lg transition-all duration-300 promptcraft-card">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <div className="flex gap-1">
                          <Badge variant="outline" className="text-xs bg-purple-600/20 text-purple-200 border-purple-600/30">
                            {formatLabel(prompt.format)}
                          </Badge>
                          <Badge variant="secondary" className="text-xs bg-purple-600/20 text-purple-200 border-purple-600/30">
                            {prompt.detailLevel}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-1">
                          {prompt.rating && (
                            <div className="flex">
                              {[...Array(5)].map((_, i) => (
                                <Star 
                                  key={i} 
                                  className={`w-3 h-3 ${i < prompt.rating! ? 'fill-yellow-400 text-yellow-400' : 'text-purple-600'}`} 
                                />
                              ))}
                            </div>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleToggleFavorite(prompt)
                            }}
                            className="h-6 w-6 p-0 text-purple-400 hover:text-purple-200"
                          >
                            {prompt.isFavorite || favoritePrompts.some(f => f.id === prompt.id) ? (
                              <Heart className="w-3 h-3 fill-red-500 text-red-500" />
                            ) : (
                              <HeartOff className="w-3 h-3" />
                            )}
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent onClick={() => handleLoadPrompt(prompt)}>
                      <p className="text-sm text-purple-300 line-clamp-3">
                        {prompt.userRequest ? `${prompt.userRequest.substring(0, 100)}...` : 
                         prompt.content ? `${prompt.content.substring(0, 150)}...` : 'No content available'}
                      </p>
                      <p className="text-xs text-purple-500 mt-2">
                        {prompt.timestamp.toLocaleString()}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Favorites Section */}
        {favoritePrompts.length > 0 && (
          <Card className="mt-8 promptcraft-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center">
                    <Heart className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-purple-100">Favorite Prompts</CardTitle>
                    <CardDescription className="text-purple-300">
                      Your saved favorite prompts
                    </CardDescription>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFavorites(!showFavorites)}
                  className="border-purple-600/50 text-purple-200 hover:bg-purple-600/20"
                >
                  {showFavorites ? 'Hide' : 'Show'}
                </Button>
              </div>
            </CardHeader>
            {showFavorites && (
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {favoritePrompts.map((prompt) => (
                    <Card key={prompt.id} className="cursor-pointer hover:shadow-lg transition-all duration-300 promptcraft-card">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <div className="flex gap-1">
                            <Badge variant="outline" className="text-xs bg-purple-600/20 text-purple-200 border-purple-600/30">
                              {formatLabel(prompt.format)}
                            </Badge>
                            <Badge variant="secondary" className="text-xs bg-purple-600/20 text-purple-200 border-purple-600/30">
                              {prompt.detailLevel}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-1">
                            {prompt.rating && (
                              <div className="flex">
                                {[...Array(5)].map((_, i) => (
                                  <Star 
                                    key={i} 
                                    className={`w-3 h-3 ${i < prompt.rating! ? 'fill-yellow-400 text-yellow-400' : 'text-purple-600'}`} 
                                  />
                                ))}
                              </div>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleToggleFavorite(prompt)
                              }}
                              className="h-6 w-6 p-0 text-red-500 hover:text-red-400"
                            >
                              <Heart className="w-3 h-3 fill-red-500 text-red-500" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent onClick={() => handleLoadPrompt(prompt)}>
                        <p className="text-sm text-purple-300 line-clamp-3">
                          {prompt.userRequest ? `${prompt.userRequest.substring(0, 100)}...` : 
                           prompt.content ? `${prompt.content.substring(0, 150)}...` : 'No content available'}
                        </p>
                        <p className="text-xs text-purple-500 mt-2">
                          {prompt.timestamp.toLocaleString()}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            )}
          </Card>
        )}
      </div>
    </div>
  )
}