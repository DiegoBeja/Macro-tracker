import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import {createBrowserRouter, RouterProvider} from "react-router-dom"
import Summary from './pages/summaryMacros.jsx'
import Chat from './pages/chat.jsx'

const router = createBrowserRouter([
  {path: "/", element: <Chat />},
  {path: "/chat", element: <Chat />},
  {path: "/summary", element: <Summary />},
]);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router}/>
  </StrictMode>,
) 
