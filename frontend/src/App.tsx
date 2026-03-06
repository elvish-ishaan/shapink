import './App.css'
import { Route, Routes } from 'react-router'
import Board from './pages/Board'
import Home from './pages/Home'
import NoPage from './pages/NoPage'
import Layout from './pages/Layout'

function App() {
  return (
    <div className="routes-container">
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path='/board' element={<Board />} />
          <Route path="*" element={<NoPage />} />
        </Route>
      </Routes>
    </div>
  )
}

export default App
