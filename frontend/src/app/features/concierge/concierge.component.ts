import { ChangeDetectionStrategy, Component, computed, inject, signal, viewChild, ElementRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Bot, BookOpen, CornerDownLeft, Feather, Library, Send, Sparkles, User } from 'lucide-angular';
import { LucideAngularModule } from 'lucide-angular';

import { AiApiService, type ChatMessage } from '@core/api/ai-api.service';

/** Accessible, responsive conversational discovery workspace. */
@Component({
  selector: 'app-concierge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, LucideAngularModule],
  templateUrl: './concierge.component.html',
  styleUrl: './concierge.component.scss',
})
export class ConciergeComponent {
  private readonly aiApi = inject(AiApiService);
  private readonly conversationEnd = viewChild<ElementRef<HTMLDivElement>>('conversationEnd');

  protected readonly BotIcon = Bot;
  protected readonly BookOpenIcon = BookOpen;
  protected readonly CornerDownLeftIcon = CornerDownLeft;
  protected readonly FeatherIcon = Feather;
  protected readonly LibraryIcon = Library;
  protected readonly SendIcon = Send;
  protected readonly SparklesIcon = Sparkles;
  protected readonly UserIcon = User;

  protected readonly messages = signal<ChatMessage[]>([
    {
      role: 'assistant',
      content: 'Tell me what you want to feel, learn, or get lost in. I’ll help you find a thoughtful path through the catalogue.',
    },
  ]);
  protected readonly draft = signal('');
  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly canSend = computed(() => this.draft().trim().length > 0 && !this.sending());

  protected readonly prompts = [
    'A hopeful novel for a quiet weekend',
    'Books about art and identity',
    'A short classic under 200 pages',
    'Something like my favorite mysteries, but warmer',
  ];

  usePrompt(prompt: string): void {
    this.draft.set(prompt);
  }

  onMessageKeydown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      this.send();
    }
  }

  send(): void {
    const message = this.draft().trim();
    if (!message || this.sending()) return;

    const history = this.messages().slice(-10);
    this.messages.update((items) => [...items, { role: 'user', content: message }]);
    this.draft.set('');
    this.error.set(null);
    this.sending.set(true);
    this.scrollToLatest();

    this.aiApi.chat(message, history).subscribe({
      next: (response) => {
        this.messages.update((items) => [
          ...items,
          { role: 'assistant', content: response.reply, notice: response.notice },
        ]);
        this.sending.set(false);
        this.scrollToLatest();
      },
      error: () => {
        this.error.set('The concierge lost the thread. Please try your message again.');
        this.sending.set(false);
        this.scrollToLatest();
      },
    });
  }

  private scrollToLatest(): void {
    requestAnimationFrame(() => this.conversationEnd()?.nativeElement.scrollIntoView({ behavior: 'smooth' }));
  }
}
