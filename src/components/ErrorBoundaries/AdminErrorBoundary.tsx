"use client";

import { BaseErrorBoundary } from './BaseErrorBoundary';
import { ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

export function AdminErrorBoundary({ children }: Props) {
  return (
    <BaseErrorBoundary
      fallbackTitle="Admin Panel Error"
      fallbackMessage="The admin panel encountered an error. Please try again or contact support if the issue persists."
      showDetails={process.env.NODE_ENV === 'development'}
    >
      {children}
    </BaseErrorBoundary>
  );
}

