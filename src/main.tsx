import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { loadBloodWasm } from './utils/bloodWasm.ts';
import './index.css';

const root = createRoot(document.getElementById('root')!);

// Load the compiled Blood WebAssembly core before mounting so the first frame uses it.
void loadBloodWasm().finally(() => {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
