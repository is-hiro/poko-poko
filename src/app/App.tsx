import Home from '@/pages/home';
import { Route, Routes } from 'react-router-dom';
import './styles/global.scss';

function App() {
  return (
    <Routes>
      <Route path="/" Component={Home}></Route>
    </Routes>
  );
}

export default App;
