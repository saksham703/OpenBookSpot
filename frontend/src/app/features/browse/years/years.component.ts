import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ArrowLeft, Calendar, LucideAngularModule } from 'lucide-angular';
import { RevealDirective } from '@shared/directives/reveal.directive';

interface YearItem {
  label: string;
  yearFrom: number;
  yearTo: number;
}

/**
 * Year browse page — shows classic decades and modern years as chips.
 * Clicking any chip navigates to the book catalogue filtered by that year range.
 */
@Component({
  selector: 'app-years',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LucideAngularModule, RevealDirective],
  templateUrl: './years.component.html',
  styleUrl: './years.component.scss',
})
export class YearsComponent {
  private readonly router = inject(Router);

  protected readonly ArrowLeftIcon = ArrowLeft;
  protected readonly CalendarIcon = Calendar;

  protected readonly classicDecades: readonly YearItem[] = [
    { label: '1900s', yearFrom: 1900, yearTo: 1909 },
    { label: '1910s', yearFrom: 1910, yearTo: 1919 },
    { label: '1920s', yearFrom: 1920, yearTo: 1929 },
    { label: '1930s', yearFrom: 1930, yearTo: 1939 },
    { label: '1940s', yearFrom: 1940, yearTo: 1949 },
    { label: '1950s', yearFrom: 1950, yearTo: 1959 },
    { label: '1960s', yearFrom: 1960, yearTo: 1969 },
    { label: '1970s', yearFrom: 1970, yearTo: 1979 },
    { label: '1980s', yearFrom: 1980, yearTo: 1989 },
    { label: '1990s', yearFrom: 1990, yearTo: 1999 },
  ];

  protected readonly modernYears: readonly YearItem[] = Array.from(
    { length: 25 },
    (_, i) => { const y = 2000 + i; return { label: `${y}`, yearFrom: y, yearTo: y }; },
  );

  /** Navigate to the book catalogue filtered by a year range. */
  protected browse(yearFrom: number, yearTo: number): void {
    void this.router.navigate(['/books'], { queryParams: { year_from: yearFrom, year_to: yearTo } });
  }
}
