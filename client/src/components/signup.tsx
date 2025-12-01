import { useState } from "react"
import axios from "axios";
import { useNavigate } from "react-router-dom";

export default function Signup () {
  const [name , setname] = useState("") ;
  const [username , setusername] = useState("") ;
  const [password , setpassword] = useState("") ;
  const navigate = useNavigate() ;

  async function handleclick() {
    const response = await axios.post("http://localhost:3000/signup" , {
      name , username , password
    })
    if (response.statusText == "OK"){
      localStorage.setItem("uId" , response.data.uId) ;
      console.log(response.data.message) ;
      setname("") ;
      setusername("") ;
      setpassword("") ;
      navigate("/") ;
    }
  }

  return(
    <div className="w-full h-screen bg-teal-200 flex flex-col gap-2 justify-center items-center">
      <div className=" flex ">
        <div className="p-2 text-2xl">
          Name : 
        </div>
        <input value={name} onChange={(e) => setname(e.target.value)} className="border-2 border-gray-300 rounded-2xl p-2" type="text" />
      </div>
      <div className=" flex ">
        <div className="p-2 text-2xl">
          username : 
        </div>
        <input value={username} onChange={(e) => setusername(e.target.value)}  className="border-2 border-gray-300 rounded-2xl p-2" type="text" />
      </div>
      <div className=" flex ">
        <div className="p-2 text-2xl">
          password : 
        </div>
        <input value={password} onChange={(e) => setpassword(e.target.value)}  className="border-2 border-gray-300 rounded-2xl p-2" type="text" />
      </div>
      <button onClick={() => handleclick()} className="bg-green-300 p-2 rounded-2xl border-2 border-green-500 font-medium text-gray-800">Create</button>
    </div>
  )
}