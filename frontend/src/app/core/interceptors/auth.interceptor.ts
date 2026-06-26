import { HttpInterceptorFn } from '@angular/common/http';

/** Envía cookies de sesión a las peticiones del API */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req.clone({ withCredentials: true }));
};
