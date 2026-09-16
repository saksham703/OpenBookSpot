import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ArrowLeft, BookOpen, LucideAngularModule } from 'lucide-angular';
import { RevealDirective } from '@shared/directives/reveal.directive';

interface AuthorItem {
  name: string;
  genre: string;
  gradient: string;
  searchName: string;
}

/**
 * Famous Authors page — displays a curated grid of literary greats.
 * Clicking any card navigates to the book catalogue filtered by that author.
 */
@Component({
  selector: 'app-authors',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LucideAngularModule, RevealDirective],
  templateUrl: './authors.component.html',
  styleUrl: './authors.component.scss',
})
export class AuthorsComponent {
  private readonly router = inject(Router);

  protected readonly ArrowLeftIcon = ArrowLeft;
  protected readonly BookOpenIcon = BookOpen;

  protected readonly authors: readonly AuthorItem[] = [
    { name: 'William Shakespeare',    genre: 'Plays & Poetry',          gradient: 'linear-gradient(135deg,#4338ca,#818cf8)', searchName: 'William Shakespeare'    },
    { name: 'Agatha Christie',        genre: 'Mystery & Crime',         gradient: 'linear-gradient(135deg,#be185d,#f472b6)', searchName: 'Agatha Christie'        },
    { name: 'J.K. Rowling',           genre: 'Fantasy',                 gradient: 'linear-gradient(135deg,#7c3aed,#a78bfa)', searchName: 'J.K. Rowling'           },
    { name: 'Charles Dickens',        genre: 'Victorian Fiction',       gradient: 'linear-gradient(135deg,#b45309,#fbbf24)', searchName: 'Charles Dickens'        },
    { name: 'Leo Tolstoy',            genre: 'Russian Literature',      gradient: 'linear-gradient(135deg,#065f46,#34d399)', searchName: 'Leo Tolstoy'            },
    { name: 'Jane Austen',            genre: 'Regency Romance',         gradient: 'linear-gradient(135deg,#9d174d,#fb7185)', searchName: 'Jane Austen'            },
    { name: 'Mark Twain',             genre: 'American Classics',       gradient: 'linear-gradient(135deg,#0e7490,#22d3ee)', searchName: 'Mark Twain'             },
    { name: 'Ernest Hemingway',       genre: 'Modern Literature',       gradient: 'linear-gradient(135deg,#991b1b,#f87171)', searchName: 'Ernest Hemingway'       },
    { name: 'George Orwell',          genre: 'Dystopian Fiction',       gradient: 'linear-gradient(135deg,#1e293b,#64748b)', searchName: 'George Orwell'          },
    { name: 'Stephen King',           genre: 'Horror & Thriller',       gradient: 'linear-gradient(135deg,#1c1917,#78716c)', searchName: 'Stephen King'           },
    { name: 'F. Scott Fitzgerald',    genre: 'The Roaring Twenties',    gradient: 'linear-gradient(135deg,#854d0e,#facc15)', searchName: 'F. Scott Fitzgerald'    },
    { name: 'Victor Hugo',            genre: 'French Literature',       gradient: 'linear-gradient(135deg,#1d4ed8,#60a5fa)', searchName: 'Victor Hugo'            },
    { name: 'Arthur Conan Doyle',     genre: 'Detective Fiction',       gradient: 'linear-gradient(135deg,#0f766e,#2dd4bf)', searchName: 'Arthur Conan Doyle'     },
    { name: 'Virginia Woolf',         genre: 'Modernist Literature',    gradient: 'linear-gradient(135deg,#6d28d9,#c4b5fd)', searchName: 'Virginia Woolf'         },
    { name: 'Gabriel Garcia Marquez', genre: 'Magical Realism',         gradient: 'linear-gradient(135deg,#c2410c,#fb923c)', searchName: 'Gabriel Garcia Marquez' },
  ];

  /** Returns the uppercase initials of an author name (max 2 letters). */
  protected initials(name: string): string {
    return name.split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(w => w[0].toUpperCase())
      .join('');
  }

  /** Navigate to the book catalogue filtered by this author. */
  protected browse(searchName: string): void {
    void this.router.navigate(['/books'], { queryParams: { author: searchName } });
  }
}
