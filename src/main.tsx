import React from 'react'
import ReactDOM from 'react-dom/client'
import SegmentERD from '../segment-schema-viz'
import PasswordGate from './PasswordGate'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PasswordGate>
      <SegmentERD />
    </PasswordGate>
  </React.StrictMode>,
)
