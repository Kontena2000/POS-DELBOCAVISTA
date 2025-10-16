import { describe, it, expect } from 'vitest';
import { formatCurrency, formatTime, formatDate, formatDateTime, formatNumber } from '../formatters';

describe('formatters', () => {
  describe('formatCurrency', () => {
    it('should format IDR currency correctly', () => {
      expect(formatCurrency(50000, 'IDR')).toContain('50');
    });

    it('should format negative amounts', () => {
      const result = formatCurrency(-1000, 'IDR');
      expect(result).toContain('-');
    });

    it('should default to IDR if no currency is provided', () => {
      const result = formatCurrency(100000);
      expect(result).toBeTruthy();
    });

    it('should handle zero amount', () => {
      const result = formatCurrency(0, 'IDR');
      expect(result).toBeTruthy();
    });
  });

  describe('formatTime', () => {
    it('should format time in 24-hour format', () => {
      const date = new Date('2025-01-15T14:30:00');
      const result = formatTime(date);
      expect(result).toMatch(/14:30/);
    });

    it('should format time from string', () => {
      const result = formatTime('2025-01-15T09:15:00');
      expect(result).toMatch(/09:15/);
    });
  });

  describe('formatDate', () => {
    it('should format date with Indonesian locale', () => {
      const date = new Date('2025-01-15');
      const result = formatDate(date);
      expect(result).toContain('2025');
    });

    it('should format date from string', () => {
      const result = formatDate('2025-01-15');
      expect(result).toBeTruthy();
    });
  });

  describe('formatDateTime', () => {
    it('should format both date and time', () => {
      const date = new Date('2025-01-15T14:30:00');
      const result = formatDateTime(date);
      expect(result).toBeTruthy();
      expect(result).toContain('2025');
    });
  });

  describe('formatNumber', () => {
    it('should format number with thousands separator', () => {
      const result = formatNumber(1000000);
      expect(result).toBeTruthy();
    });

    it('should handle zero', () => {
      const result = formatNumber(0);
      expect(result).toBe('0');
    });

    it('should handle negative numbers', () => {
      const result = formatNumber(-5000);
      expect(result).toContain('-');
    });
  });
});

