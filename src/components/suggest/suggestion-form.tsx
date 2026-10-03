"use client";

import { useState } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { suggestMedicine, SuggestMedicineOutput } from "@/ai/flows/intelligent-medicine-suggestion";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useLanguage } from "@/hooks/use-language";
import { Loader2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const formSchema = z.object({
  symptoms: z.string().min(10, {
    message: "Symptoms must be at least 10 characters.",
  }),
});

type FormValues = z.infer<typeof formSchema>;

export function SuggestionForm() {
  const { t } = useLanguage();
  const [suggestion, setSuggestion] = useState<SuggestMedicineOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      symptoms: "",
    },
  });

  const onSubmit: SubmitHandler<FormValues> = async (data) => {
    setIsLoading(true);
    setError(null);
    setSuggestion(null);
    try {
      const result = await suggestMedicine({ symptoms: data.symptoms });
      setSuggestion(result);
    } catch (e) {
      console.error(e);
      setError(t('error_fetching_suggestion'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="symptoms"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('symptom_description_label')}</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={t('symptom_description_placeholder')}
                    className="min-h-[100px]"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isLoading ? t('suggestion_loading') : t('get_suggestion')}
          </Button>
        </form>
      </Form>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {suggestion && (
        <Card>
          <CardHeader>
            <CardTitle>{t('ai_suggestion_result')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-semibold">{t('suggested_medicines')}</h3>
              <p>{suggestion.suggestedMedicines}</p>
            </div>
            <div>
              <h3 className="font-semibold">{t('explanation')}</h3>
              <p className="text-muted-foreground">{suggestion.explanation}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
