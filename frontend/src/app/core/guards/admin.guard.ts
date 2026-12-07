import { inject } from '@angular/core';
import { Router } from '@angular/router';
import type { CanActivateFn } from '@angular/router';
import { Store } from '@ngrx/store';
import { combineLatest, filter, map, take } from 'rxjs';

import { TokenService } from '@core/services/token.service';
import { environment } from '@env/environment';
import {
  selectAuthInitialized,
  selectCurrentUser,
} from '@store/auth/auth.selectors';

/** Allows the admin area only after the authenticated role is known. */
export const adminGuard: CanActivateFn = () => {
  const store = inject(Store);
  const router = inject(Router);
  const tokenService = inject(TokenService);
  const hasStoredToken = !!tokenService.get();

  return combineLatest([
    store.select(selectCurrentUser),
    store.select(selectAuthInitialized),
  ]).pipe(
    filter(
      ([user, initialized]) =>
        !!user || initialized || environment.authBypass || !hasStoredToken,
    ),
    take(1),
    map(([user]) => {
      if (user?.role === 'admin') {
        return true;
      }
      return router.createUrlTree([user ? '/' : '/login']);
    }),
  );
};
