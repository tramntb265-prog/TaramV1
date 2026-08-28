export interface LoggerContract {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
}

export interface ReportingEngineContract {
  publish(event: string, payload?: Record<string, unknown>): void | Promise<void>;
}

export interface HealingEngineContract {
  run<T>(action: () => Promise<T>, metadata?: Record<string, unknown>): Promise<T>;
}

export interface ConfigurationContract {
  get<T = unknown>(key: string): T | undefined;
}

export interface ExecutionContextContract {
  logger?: LoggerContract;
  reporting?: ReportingEngineContract;
  healing?: HealingEngineContract;
  configuration?: ConfigurationContract;
  services?: Record<string, unknown>;
}
