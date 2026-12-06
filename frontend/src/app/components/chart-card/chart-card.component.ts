import {
  AfterViewInit,
  Component,
  ElementRef,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
  input,
} from '@angular/core';
import { Chart, ChartConfiguration, ChartType, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-chart-card',
  standalone: true,
  templateUrl: './chart-card.component.html',
  styleUrl: './chart-card.component.scss',
})
export class ChartCardComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('chartCanvas') chartCanvas?: ElementRef<HTMLCanvasElement>;

  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly type = input<ChartType>('bar');
  readonly labels = input<string[]>([]);
  readonly datasets = input<ChartConfiguration['data']['datasets']>([]);
  readonly height = input(250);
  readonly emptyMessage = input('No data available for chart.');

  private chartInstance: Chart | null = null;
  private viewReady = false;

  hasData(): boolean {
    return this.labels().length > 0 && this.datasets().some((ds) => (ds.data?.length ?? 0) > 0);
  }

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.renderChart();
  }

  ngOnChanges(_changes: SimpleChanges): void {
    if (this.viewReady) {
      queueMicrotask(() => this.renderChart());
    }
  }

  ngOnDestroy(): void {
    this.destroyChart();
  }

  private renderChart(): void {
    this.destroyChart();
    if (!this.hasData() || !this.chartCanvas?.nativeElement) {
      return;
    }

    const chartType = this.type();
    const isCircular = chartType === 'doughnut' || chartType === 'pie';

    this.chartInstance = new Chart(this.chartCanvas.nativeElement, {
      type: chartType,
      data: {
        labels: this.labels(),
        datasets: this.datasets(),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: isCircular ? 'bottom' : 'top',
            labels: {
              usePointStyle: true,
              boxWidth: 8,
              padding: 16,
              font: {
                family: 'Inter, Segoe UI, sans-serif',
                size: 12,
              },
            },
          },
        },
        scales: isCircular
          ? undefined
          : {
              x: {
                grid: { display: false },
                ticks: { font: { size: 11 } },
              },
              y: {
                beginAtZero: true,
                ticks: { precision: 0, font: { size: 11 } },
                grid: { color: '#f1f5f9' },
              },
            },
      },
    });
  }

  private destroyChart(): void {
    if (this.chartInstance) {
      this.chartInstance.destroy();
      this.chartInstance = null;
    }
  }
}
