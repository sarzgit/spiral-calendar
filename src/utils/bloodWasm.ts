export interface BloodCoreExports {
  sc_is_leap_year(year: number): number;
  sc_days_in_month(year: number, month: number): number;
  sc_weekday_mon(year: number, month: number, day: number): number;
  sc_add_months_pack(year: number, month: number, delta: number): number;
  sc_effective_billing_day(
    billingDay: number,
    isYearly: number,
    billingMonth: number,
    year: number,
    month: number,
  ): number;
  sc_grid_start_offset(year: number, month: number): number;
  sc_grid_cell_count(year: number, month: number): number;
  sc_round_cents(amount: number): bigint;
  sc_curl_roll_pos(progress: number): number;
  sc_curl_radius_ratio(progress: number): number;
  sc_curl_tilt_deg(progress: number): number;
  sc_curl_alpha(progress: number): number;
  sc_curl_shadow_alpha(progress: number): number;
  sc_curl_width_expand(progress: number): number;
}

let instance: BloodCoreExports | null = null;
let loadPromise: Promise<boolean> | null = null;

export function getBloodCore(): BloodCoreExports | null {
  return instance;
}

export function isBloodWasmActive(): boolean {
  return instance !== null;
}

export function loadBloodWasm(url = `${import.meta.env.BASE_URL}spiral_calendar.wasm`): Promise<boolean> {
  if (instance) return Promise.resolve(true);
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    try {
      const response = await fetch(url);
      if (!response.ok) return false;
      const bytes = await response.arrayBuffer();
      const { instance: wasmInstance } = await WebAssembly.instantiate(bytes, {});
      const exportsObj = wasmInstance.exports as Partial<BloodCoreExports> & {
        __wasm_call_ctors?: () => void;
      };
      if (typeof exportsObj.__wasm_call_ctors === 'function') {
        exportsObj.__wasm_call_ctors();
      }
      if (
        typeof exportsObj.sc_days_in_month === 'function' &&
        typeof exportsObj.sc_curl_roll_pos === 'function' &&
        typeof exportsObj.sc_round_cents === 'function'
      ) {
        instance = exportsObj as BloodCoreExports;
        return true;
      }
      return false;
    } catch {
      return false;
    }
  })();

  return loadPromise;
}
