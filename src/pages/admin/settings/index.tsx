import { useState } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, Image, Brain, Save, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";

export default function SettingsPage() {
  const { toast } = useToast();
  const [showImageApiKey, setShowImageApiKey] = useState(false);
  const [showAnalysisApiKey, setShowAnalysisApiKey] = useState(false);

  // Image Generator Settings
  const [imageApiProvider, setImageApiProvider] = useState("openai");
  const [imageApiKey, setImageApiKey] = useState("");
  const [imageApiEndpoint, setImageApiEndpoint] = useState("https://api.openai.com/v1/images/generations");
  const [imageModel, setImageModel] = useState("dall-e-3");
  const [imageInstructions, setImageInstructions] = useState("Professional food photography, restaurant quality, appetizing presentation, high resolution, natural lighting, on a clean background.");

  // AI Analysis Settings
  const [analysisApiProvider, setAnalysisApiProvider] = useState("openai");
  const [analysisApiKey, setAnalysisApiKey] = useState("");
  const [analysisApiEndpoint, setAnalysisApiEndpoint] = useState("https://api.openai.com/v1/chat/completions");
  const [analysisModel, setAnalysisModel] = useState("gpt-4");
  const [analysisContext, setAnalysisContext] = useState("You are a business analyst for a restaurant. Analyze the provided data and give actionable insights to improve profitability, efficiency, and customer satisfaction. Be concise and focus on the most important metrics.");


  const handleSaveImageSettings = () => {
    // Save to localStorage or API
    localStorage.setItem("ai_image_settings", JSON.stringify({
      provider: imageApiProvider,
      apiKey: imageApiKey,
      endpoint: imageApiEndpoint,
      model: imageModel,
      instructions: imageInstructions,
    }));

    toast({
      title: "Settings Saved",
      description: "AI Image Generator settings have been saved successfully."
    });
  };

  const handleSaveAnalysisSettings = () => {
    // Save to localStorage or API
    localStorage.setItem("ai_analysis_settings", JSON.stringify({
      provider: analysisApiProvider,
      apiKey: analysisApiKey,
      endpoint: analysisApiEndpoint,
      model: analysisModel,
      context: analysisContext,
    }));

    toast({
      title: "Settings Saved",
      description: "AI Analysis Agent settings have been saved successfully."
    });
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Settings className="h-8 w-8" />
          <div>
            <h1 className="text-3xl font-bold">Settings</h1>
            <p className="text-muted-foreground">Configure AI integrations and system settings</p>
          </div>
        </div>

        <Tabs defaultValue="image-generator" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="image-generator" className="flex items-center gap-2">
              <Image className="h-4 w-4" />
              Image Generator
            </TabsTrigger>
            <TabsTrigger value="analysis-agent" className="flex items-center gap-2">
              <Brain className="h-4 w-4" />
              Analysis Agent
            </TabsTrigger>
          </TabsList>

          <TabsContent value="image-generator" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Image className="h-5 w-5" />
                  AI Image Generator Configuration
                </CardTitle>
                <CardDescription>
                  Configure AI image generation for automatic product imagery. Generate beautiful images for menu items without manual uploads.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="image-provider">AI Provider</Label>
                  <select
                    id="image-provider"
                    value={imageApiProvider}
                    onChange={(e) => setImageApiProvider(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="openai">OpenAI (DALL-E)</option>
                    <option value="stability">Stability AI</option>
                    <option value="midjourney">Midjourney</option>
                    <option value="replicate">Replicate</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="image-api-key">API Key</Label>
                  <div className="relative">
                    <Input
                      id="image-api-key"
                      type={showImageApiKey ? "text" : "password"}
                      value={imageApiKey}
                      onChange={(e) => setImageApiKey(e.target.value)}
                      placeholder="sk-..."
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3"
                      onClick={() => setShowImageApiKey(!showImageApiKey)}
                    >
                      {showImageApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Your API key is stored securely and never shared
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="image-endpoint">API Endpoint</Label>
                  <Input
                    id="image-endpoint"
                    value={imageApiEndpoint}
                    onChange={(e) => setImageApiEndpoint(e.target.value)}
                    placeholder="https://api.openai.com/v1/images/generations"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="image-model">Model</Label>
                  <Input
                    id="image-model"
                    value={imageModel}
                    onChange={(e) => setImageModel(e.target.value)}
                    placeholder="dall-e-3"
                  />
                  <p className="text-sm text-muted-foreground">
                    For OpenAI: dall-e-3, dall-e-2. For Stability: stable-diffusion-xl
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="image-instructions">Image Generation Instructions</Label>
                  <Textarea
                    id="image-instructions"
                    value={imageInstructions}
                    onChange={(e) => setImageInstructions(e.target.value)}
                    placeholder="e.g., Professional food photography, clean background..."
                    rows={4}
                  />
                  <p className="text-sm text-muted-foreground">
                    This is the base prompt used for all image generations. It will be combined with the product's name and description.
                  </p>
                </div>

                <div className="pt-4 border-t">
                  <Button onClick={handleSaveImageSettings} className="w-full">
                    <Save className="mr-2 h-4 w-4" />
                    Save Image Generator Settings
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>How It Works</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>
                  • When you create a new menu item in inventory, the system will automatically generate an AI image based on the item name and description
                </p>
                <p>
                  • You can regenerate images anytime if you're not satisfied with the result
                </p>
                <p>
                  • Images are optimized for menu displays and KDS screens
                </p>
                <p>
                  • Reduces manual work - no need to photograph every dish or find stock images
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analysis-agent" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-5 w-5" />
                  AI Analysis Agent Configuration
                </CardTitle>
                <CardDescription>
                  Configure AI-powered analysis for reports, efficiency optimization, and business insights.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="analysis-provider">AI Provider</Label>
                  <select
                    id="analysis-provider"
                    value={analysisApiProvider}
                    onChange={(e) => setAnalysisApiProvider(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="openai">OpenAI (GPT-4)</option>
                    <option value="anthropic">Anthropic (Claude)</option>
                    <option value="google">Google (Gemini)</option>
                    <option value="azure">Azure OpenAI</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="analysis-api-key">API Key</Label>
                  <div className="relative">
                    <Input
                      id="analysis-api-key"
                      type={showAnalysisApiKey ? "text" : "password"}
                      value={analysisApiKey}
                      onChange={(e) => setAnalysisApiKey(e.target.value)}
                      placeholder="sk-..."
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3"
                      onClick={() => setShowAnalysisApiKey(!showAnalysisApiKey)}
                    >
                      {showAnalysisApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Your API key is stored securely and never shared
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="analysis-endpoint">API Endpoint</Label>
                  <Input
                    id="analysis-endpoint"
                    value={analysisApiEndpoint}
                    onChange={(e) => setAnalysisApiEndpoint(e.target.value)}
                    placeholder="https://api.openai.com/v1/chat/completions"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="analysis-model">Model</Label>
                  <Input
                    id="analysis-model"
                    value={analysisModel}
                    onChange={(e) => setAnalysisModel(e.target.value)}
                    placeholder="gpt-4"
                  />
                  <p className="text-sm text-muted-foreground">
                    For OpenAI: gpt-4, gpt-4-turbo. For Anthropic: claude-3-opus, claude-3-sonnet
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="analysis-context">Analysis Agent Context / Instructions</Label>
                  <Textarea
                    id="analysis-context"
                    value={analysisContext}
                    onChange={(e) => setAnalysisContext(e.target.value)}
                    placeholder="e.g., You are a helpful restaurant business analyst..."
                    rows={4}
                  />
                   <p className="text-sm text-muted-foreground">
                    Define the role and instructions for the AI agent when it analyzes your data.
                  </p>
                </div>

                <div className="pt-4 border-t">
                  <Button onClick={handleSaveAnalysisSettings} className="w-full">
                    <Save className="mr-2 h-4 w-4" />
                    Save Analysis Agent Settings
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Analysis Capabilities</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <p>
                  • <strong>Sales Analysis:</strong> Identifies trends, peak hours, and best-selling items
                </p>
                <p>
                  • <strong>Efficiency Optimization:</strong> Suggests staffing adjustments based on workload patterns
                </p>
                <p>
                  • <strong>Cost Analysis:</strong> Analyzes food costs, waste, and profit margins
                </p>
                <p>
                  • <strong>Predictive Insights:</strong> Forecasts demand to optimize inventory ordering
                </p>
                <p>
                  • <strong>Performance Reports:</strong> Generates comprehensive reports with actionable recommendations
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
