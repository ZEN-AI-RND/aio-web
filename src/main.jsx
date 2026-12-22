import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ChatWidget from './components/ChatWidget.jsx'
import DemoRequestHost from './components/DemoRequestHost.jsx'

// ChatWidget sits beside App, not inside it, so it stays mounted (and keeps
// its conversation) while App swaps between the home and detail page trees.
// DemoRequestHost (the Request a Demo form) sits here for a similar reason.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <ChatWidget />
    <DemoRequestHost />
  </StrictMode>,
)
