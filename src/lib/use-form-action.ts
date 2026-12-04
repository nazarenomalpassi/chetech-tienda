"use client";

import { startTransition, useActionState, type FormEvent } from "react";

/**
 * React 19 vacía todo `<form action={fn}>` cuando termina la acción, aunque devuelva un error de
 * validación: la persona pierde lo que escribió. Enviando por `onSubmit` los datos quedan; cada
 * formulario se limpia a propósito cuando corresponde.
 */
export function useFormAction<State>(
  action: (state: Awaited<State>, formData: FormData) => State | Promise<State>,
  initialState: Awaited<State>,
) {
  const [state, dispatch, pending] = useActionState(action, initialState);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  }

  return [state, onSubmit, pending] as const;
}
