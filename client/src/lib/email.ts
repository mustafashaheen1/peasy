// This file handles email template management and sending
import { EmailTemplate } from '@shared/schema';
import { apiRequest } from './queryClient';

export interface EmailTemplateWithPlaceholders extends EmailTemplate {
  placeholders: string[];
}

export async function getEmailTemplates(): Promise<EmailTemplate[]> {
  return apiRequest<EmailTemplate[]>('/api/email-templates');
}

export async function updateEmailTemplate(id: number, template: Partial<EmailTemplate>): Promise<EmailTemplate> {
  return apiRequest<EmailTemplate>(`/api/email-templates/${id}`, {
    method: 'PUT',
    body: JSON.stringify(template),
    headers: { 'Content-Type': 'application/json' }
  });
}

export async function sendMatchEmail(matchId: number): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/api/matches/${matchId}/send-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  });
}

export function getTemplatePlaceholders(template: EmailTemplate): string[] {
  const placeholders: string[] = [];
  const regex = /{([^}]+)}/g;
  let match;
  
  // Extract placeholders from subject
  while ((match = regex.exec(template.subject)) !== null) {
    if (!placeholders.includes(match[1])) {
      placeholders.push(match[1]);
    }
  }
  
  // Reset regex to search from beginning of body
  regex.lastIndex = 0;
  
  // Extract placeholders from body
  while ((match = regex.exec(template.body)) !== null) {
    if (!placeholders.includes(match[1])) {
      placeholders.push(match[1]);
    }
  }
  
  return placeholders;
}

export function getEmailTemplateWithPlaceholders(template: EmailTemplate): EmailTemplateWithPlaceholders {
  return {
    ...template,
    placeholders: getTemplatePlaceholders(template)
  };
}
