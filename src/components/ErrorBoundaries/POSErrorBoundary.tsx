"use client";

import { BaseErrorBoundary } from './BaseErrorBoundary';
import { ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

export function POSErrorBoundary({ children }: Props) {
  return (
    <BaseErrorBoundary
      fallbackTitle="POS System Error"
      fallbackMessage="The POS system encountered an error. Your data is safe. Please try again or reload the page."
      showDetails={process.env.NODE_ENV === 'development'}
    >
      {children}
    </BaseErrorBoundary>
  );
}

