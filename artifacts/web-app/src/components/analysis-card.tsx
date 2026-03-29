import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AiAnalysis } from "@workspace/api-client-react/src/generated/api.schemas";
import { formatCurrency } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { motion } from "framer-motion";
import { Sparkles, TrendingUp, Lightbulb } from "lucide-react";

export function AnalysisCard({ analysis }: { analysis: AiAnalysis }) {
  if (!analysis) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="mt-6 w-full max-w-2xl"
    >
      <Card className="overflow-hidden border-primary/20 relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/50 to-primary"></div>
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2 text-primary mb-2">
            <Sparkles className="w-5 h-5" />
            <span className="text-sm font-semibold tracking-wider uppercase">AI Analysis</span>
          </div>
          <CardTitle className="text-3xl">{formatCurrency(analysis.total_spent)}</CardTitle>
          <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
            {analysis.summary}
          </p>
        </CardHeader>
        <CardContent className="space-y-8">
          
          {analysis.categories && analysis.categories.length > 0 && (
            <div className="h-48 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analysis.categories} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="#A7A7A7" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#A7A7A7" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `$${val}`} />
                  <Tooltip 
                    cursor={{fill: 'rgba(255,255,255,0.05)'}}
                    contentStyle={{ backgroundColor: '#181818', border: '1px solid #282828', borderRadius: '8px' }}
                    itemStyle={{ color: '#1DB954' }}
                  />
                  <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                    {analysis.categories.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? '#1DB954' : '#2A2A2A'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-foreground font-medium">
              <Lightbulb className="w-4 h-4 text-primary" />
              <h4>Key Insights</h4>
            </div>
            <ul className="space-y-2">
              {analysis.insights?.map((insight, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-muted-foreground bg-black/20 p-3 rounded-lg border border-white/5">
                  <TrendingUp className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          </div>
          
          <div className="flex justify-between items-center text-xs text-muted-foreground pt-4 border-t border-border/50">
            <span>Confidence Score</span>
            <div className="flex items-center gap-2">
              <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-primary rounded-full" 
                  style={{ width: `${(analysis.confidence || 0) * 100}%` }}
                />
              </div>
              <span>{Math.round((analysis.confidence || 0) * 100)}%</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
