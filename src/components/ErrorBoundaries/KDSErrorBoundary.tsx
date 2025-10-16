"use client";

import { BaseErrorBoundary } from './BaseErrorBoundary';
import { ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

export function KDSErrorBoundary({ children }: Props) {
  return (
    <BaseErrorBoundary
      fallbackTitle="Kitchen Display Error"
      fallbackMessage="The kitchen display encountered an error. Orders are still being received. Please reload to continue."
      showDetails={process.env.NODE_ENV === 'development'}
    >
      {children}
    </BaseErrorBoundary>
  );
}

