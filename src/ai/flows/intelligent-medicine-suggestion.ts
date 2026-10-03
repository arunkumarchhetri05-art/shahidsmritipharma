// A Genkit Flow for suggesting medicines based on symptom descriptions.

'use server';

/**
 * @fileOverview A medicine suggestion AI agent.
 *
 * - suggestMedicine - A function that suggests medicines based on symptoms.
 * - SuggestMedicineInput - The input type for the suggestMedicine function.
 * - SuggestMedicineOutput - The return type for the suggestMedicine function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestMedicineInputSchema = z.object({
  symptoms: z.string().describe('The description of the symptoms provided by the customer.'),
});
export type SuggestMedicineInput = z.infer<typeof SuggestMedicineInputSchema>;

const SuggestMedicineOutputSchema = z.object({
  suggestedMedicines: z
    .string()
    .describe('The suggested medicines based on the symptoms.'),
  explanation: z
    .string()
    .describe('A brief explanation of why the medicines are suggested.'),
});
export type SuggestMedicineOutput = z.infer<typeof SuggestMedicineOutputSchema>;

export async function suggestMedicine(input: SuggestMedicineInput): Promise<SuggestMedicineOutput> {
  return suggestMedicineFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestMedicinePrompt',
  input: {schema: SuggestMedicineInputSchema},
  output: {schema: SuggestMedicineOutputSchema},
  prompt: `You are a helpful pharmacist. A customer describes their symptoms to you, and you suggest medicines that may help them.

Symptoms: {{{symptoms}}}

Suggest the best medicines for the symptoms described. Provide a brief explanation of why each medicine is suggested.
`, 
  config: {
    safetySettings: [
      {
        category: 'HARM_CATEGORY_HATE_SPEECH',
        threshold: 'BLOCK_ONLY_HIGH',
      },
      {
        category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
        threshold: 'BLOCK_NONE',
      },
      {
        category: 'HARM_CATEGORY_HARASSMENT',
        threshold: 'BLOCK_MEDIUM_AND_ABOVE',
      },
      {
        category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
        threshold: 'BLOCK_LOW_AND_ABOVE',
      },
    ],
  },
});

const suggestMedicineFlow = ai.defineFlow(
  {
    name: 'suggestMedicineFlow',
    inputSchema: SuggestMedicineInputSchema,
    outputSchema: SuggestMedicineOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
