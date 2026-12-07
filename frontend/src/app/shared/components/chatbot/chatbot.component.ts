import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import {
  Bot,
  ChevronDown,
  GripVertical,
  LucideAngularModule,
  Maximize2,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-angular';

import { AiApiService, type ChatMessage } from '@core/api/ai-api.service';
import { selectIsAuthenticated } from '@store/auth/auth.selectors';

type Position = { x: number; y: number };
type DragState = { offsetX: number; offsetY: number; startX: number; startY: number; moved: boolean };

@Component({
  selector: 'app-chatbot',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, LucideAngularModule, RouterLink],
  templateUrl: './chatbot.component.html',
  styleUrl: './chatbot.component.scss',
})
export class ChatbotComponent implements AfterViewInit {
  private readonly aiApi = inject(AiApiService);
  private readonly router = inject(Router);
  private readonly store = inject(Store);
  private readonly widget = viewChild<ElementRef<HTMLElement>>('widget');
  private readonly conversationEnd = viewChild<ElementRef<HTMLDivElement>>('conversationEnd');
  private readonly input = viewChild<ElementRef<HTMLTextAreaElement>>('chatInput');
  private dragState: DragState | null = null;
  private suppressLauncherClick = false;

  protected readonly BotIcon = Bot;
  protected readonly ChevronDownIcon = ChevronDown;
  protected readonly GripIcon = GripVertical;
  protected readonly MaximizeIcon = Maximize2;
  protected readonly MessageIcon = MessageCircle;
  protected readonly ResetIcon = RotateCcw;
  protected readonly SendIcon = Send;
  protected readonly SparklesIcon = Sparkles;

  protected readonly isAuthenticated = toSignal(this.store.select(selectIsAuthenticated), {
    initialValue: false,
  });
  protected readonly isOpen = signal(false);
  protected readonly isDragging = signal(false);
  protected readonly position = signal<Position | null>(null);
  protected readonly draft = signal('');
  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly messages = signal<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Hi! I’m your OpenBookSpot assistant. Ask me about books, the app, or anything else you’re curious about.',
    },
  ]);
  protected readonly canSend = computed(() => !!this.draft().trim() && !this.sending());
  protected readonly promptSuggestions = [
    'Recommend a book for my mood',
    'How do I track my reading?',
    'What makes a good mystery novel?',
  ];

  ngAfterViewInit(): void {
    const saved = localStorage.getItem('openbookspot.chatbot-position');
    if (!saved) return;

    try {
      const position = JSON.parse(saved) as Position;
      if (Number.isFinite(position.x) && Number.isFinite(position.y)) {
        this.position.set(this.clampPosition(position));
      }
    } catch {
      localStorage.removeItem('openbookspot.chatbot-position');
    }
  }

  @HostListener('window:resize')
  onResize(): void {
    this.position.update((position) => (position ? { ...position } : position));
  }

  protected displayPosition(): Position | null {
    const position = this.position();
    return position ? this.clampPosition(position) : null;
  }

  toggle(): void {
    this.isOpen.update((open) => !open);
    requestAnimationFrame(() => {
      if (this.isOpen()) this.input()?.nativeElement.focus();
    });
  }

  resetPosition(): void {
    this.position.set(null);
    localStorage.removeItem('openbookspot.chatbot-position');
  }

  openFromLauncher(): void {
    if (this.suppressLauncherClick) {
      this.suppressLauncherClick = false;
      return;
    }
    this.toggle();
  }

  clearConversation(): void {
    if (this.sending()) return;
    this.messages.set([
      {
        role: 'assistant',
        content: 'Fresh page, fresh question. What would you like to explore?',
      },
    ]);
    this.error.set(null);
  }

  useSuggestion(prompt: string): void {
    if (!this.isAuthenticated()) return;
    this.draft.set(prompt);
    this.input()?.nativeElement.focus();
  }

  onComposerKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.send();
    }
  }

  send(): void {
    if (!this.isAuthenticated()) return;
    const content = this.draft().trim();
    if (!content || this.sending()) return;

    const history = this.messages().slice(-10);
    this.messages.update((messages) => [...messages, { role: 'user', content }]);
    this.draft.set('');
    this.error.set(null);
    this.sending.set(true);
    this.scrollToLatest();

    const bookMatch = this.router.url.match(/^\/books\/(\d+)/);
    const bookId = bookMatch ? Number(bookMatch[1]) : undefined;
    this.aiApi.chat(content, history, bookId).subscribe({
      next: (response) => {
        this.messages.update((messages) => [
          ...messages,
          { role: 'assistant', content: response.reply, notice: response.notice },
        ]);
        this.sending.set(false);
        this.scrollToLatest();
      },
      error: () => {
        this.error.set('I could not reach the assistant. Please try again in a moment.');
        this.sending.set(false);
        this.scrollToLatest();
      },
    });
  }

  startDrag(event: PointerEvent): void {
    if (event.button !== 0) return;
    const element = this.widget()?.nativeElement;
    if (!element) return;

    const rect = element.getBoundingClientRect();
    this.dragState = {
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };
    this.isDragging.set(true);
    const target = event.currentTarget as HTMLElement;
    try {
      target.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic pointer events do not have an active pointer to capture.
    }
    event.preventDefault();
  }

  drag(event: PointerEvent): void {
    if (!this.dragState) return;
    const distance = Math.hypot(
      event.clientX - this.dragState.startX,
      event.clientY - this.dragState.startY,
    );
    this.dragState.moved = this.dragState.moved || distance > 5;
    if (!this.dragState.moved) return;
    this.position.set(
      this.clampPosition({
        x: event.clientX - this.dragState.offsetX,
        y: event.clientY - this.dragState.offsetY,
      }),
    );
    event.preventDefault();
  }

  endDrag(event: PointerEvent): void {
    if (!this.dragState) return;
    const position = this.position();
    this.suppressLauncherClick = !this.isOpen() && this.dragState.moved;
    if (position && this.dragState.moved) {
      localStorage.setItem('openbookspot.chatbot-position', JSON.stringify(position));
    }
    this.dragState = null;
    this.isDragging.set(false);
    const target = event.currentTarget as HTMLElement;
    if (target.hasPointerCapture?.(event.pointerId)) target.releasePointerCapture(event.pointerId);
  }

  private clampPosition(position: Position): Position {
    const width = this.isOpen() ? Math.min(390, window.innerWidth - 24) : 64;
    const height = this.isOpen()
      ? Math.min(window.innerWidth <= 520 ? 650 : 620, window.innerHeight - 24)
      : 64;
    const margin = 12;
    return {
      x: Math.min(Math.max(margin, position.x), Math.max(margin, window.innerWidth - width - margin)),
      y: Math.min(Math.max(margin, position.y), Math.max(margin, window.innerHeight - height - margin)),
    };
  }

  private scrollToLatest(): void {
    requestAnimationFrame(() => {
      this.conversationEnd()?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
  }
}
