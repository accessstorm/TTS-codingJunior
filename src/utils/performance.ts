import { PerformanceMetrics } from '@/types';

export class PerformanceMonitor {
  private metrics: PerformanceMetrics[] = [];
  private currentSession: {
    sttStart?: number;
    llmStart?: number;
    ttsStart?: number;
    totalStart?: number;
  } = {};

  startSession(): void {
    this.currentSession.totalStart = performance.now();
  }

  startSTT(): void {
    this.currentSession.sttStart = performance.now();
  }

  endSTT(): number {
    if (!this.currentSession.sttStart) return 0;
    const sttTime = performance.now() - this.currentSession.sttStart;
    this.currentSession.sttStart = undefined;
    return sttTime;
  }

  startLLM(): void {
    this.currentSession.llmStart = performance.now();
  }

  endLLM(): number {
    if (!this.currentSession.llmStart) return 0;
    const llmTime = performance.now() - this.currentSession.llmStart;
    this.currentSession.llmStart = undefined;
    return llmTime;
  }

  startTTS(): void {
    this.currentSession.ttsStart = performance.now();
  }

  endTTS(): number {
    if (!this.currentSession.ttsStart) return 0;
    const ttsTime = performance.now() - this.currentSession.ttsStart;
    this.currentSession.ttsStart = undefined;
    return ttsTime;
  }

  endSession(): PerformanceMetrics {
    const totalTime = this.currentSession.totalStart 
      ? performance.now() - this.currentSession.totalStart 
      : 0;

    const metrics: PerformanceMetrics = {
      sttTime: this.endSTT(),
      llmTime: this.endLLM(),
      ttsTime: this.endTTS(),
      totalTime,
      timestamp: Date.now()
    };

    this.metrics.push(metrics);
    this.currentSession = {};
    
    return metrics;
  }

  getMetrics(): PerformanceMetrics[] {
    return [...this.metrics];
  }

  getAverageMetrics(): PerformanceMetrics {
    if (this.metrics.length === 0) {
      return {
        sttTime: 0,
        llmTime: 0,
        ttsTime: 0,
        totalTime: 0,
        timestamp: Date.now()
      };
    }

    const sum = this.metrics.reduce((acc, metric) => ({
      sttTime: acc.sttTime + metric.sttTime,
      llmTime: acc.llmTime + metric.llmTime,
      ttsTime: acc.ttsTime + metric.ttsTime,
      totalTime: acc.totalTime + metric.totalTime,
      timestamp: Date.now()
    }), {
      sttTime: 0,
      llmTime: 0,
      ttsTime: 0,
      totalTime: 0,
      timestamp: Date.now()
    });

    const count = this.metrics.length;
    return {
      sttTime: sum.sttTime / count,
      llmTime: sum.llmTime / count,
      ttsTime: sum.ttsTime / count,
      totalTime: sum.totalTime / count,
      timestamp: Date.now()
    };
  }

  clearMetrics(): void {
    this.metrics = [];
  }

  exportMetrics(): string {
    return JSON.stringify({
      metrics: this.metrics,
      average: this.getAverageMetrics(),
      timestamp: new Date().toISOString()
    }, null, 2);
  }
}

// Global performance monitor instance
export const performanceMonitor = new PerformanceMonitor(); 