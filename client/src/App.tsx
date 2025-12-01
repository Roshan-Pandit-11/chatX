import { BrowserRouter, Route, Routes } from "react-router-dom"
import Landing from "./components/landing";
import Signup from "./components/signup";
import Signin from "./components/signin";

function App() {

  return(
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing/>}/>
        <Route path="/signup" element={<Signup/>}/>
        <Route path="/signin" element={<Signin/>}/>
      </Routes>
    </BrowserRouter>
  )
}

export default App
