import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom"
import { useSocket } from "../hooks/usesocket";
import Chat from "./chat";
import axios from "axios";

type friends = {
  id : string ,
  name : string
} ;

export default function Landing () {
  const socket = useSocket() ;
  const [user , setUser] = useState("") ;
  const [name , setname] = useState("") ;
  const [friends , setfriends] = useState<friends[] | null>([]) ;
  const navigate = useNavigate() ;
  let uId = (localStorage.getItem("uId")) ;

  console.log(name) ;

  useEffect(() => {
    if (!socket){
      return ;
    }
    const sendRegister = () => {
      if (!uId) return ;
        socket.send(JSON.stringify({
        type : "register" ,
        uId : uId 
      }))
    }

    if (socket.readyState === WebSocket.OPEN) {
    sendRegister();
    } else {
    socket.addEventListener("open", sendRegister, { once: true });
    }

    socket.addEventListener("open" , sendRegister , {once : true}) ;
    return () => {
      socket.removeEventListener("open" , sendRegister) ;
    }
  } , [socket , uId]) ;

  useEffect(() => {
    if (!uId) return ;
    getUserDetails(uId) ;
  }, [uId]) ;

  async function getUserDetails(id : string) {
    const response = await axios.post("http://localhost:3000/me" , {
     uId : uId
    }) ;
    const users = response.data ;
    setfriends(users.user) ;
    console.log(users) ;
  }


 return (
    <div className="h-screen bg-gray-100">
      {uId ? (
        // --- Main Chat Layout (User Logged In) ---
        <div className="flex w-full h-screen shadow-2xl overflow-hidden">
          
          {/* --- Sidebar (Friends List & Search) --- */}
          <div className="w-full h-full sm:w-1/3 md:w-[300px] lg:w-[320px] xl:w-[350px] flex-shrink-0 
                      border-r border-gray-200 bg-white flex flex-col">
            
            {/* Search Input */}
            <div className="p-4 border-b border-gray-100 shadow-sm">
              <input 
                type="text" 
                className="w-full p-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition duration-150" 
                placeholder="Search friends or chats..." 
              />
            </div>

            {/* Random Chat Option */}
            <div 
              onClick={() => {
                setUser("random");
                setname("Random");
              }} 
              className="p-4 bg-indigo-50 hover:bg-indigo-100 cursor-pointer border-b-2 border-indigo-200 transition duration-150"
            >
              <div className="font-semibold text-indigo-700 flex items-center gap-3">
                <span className="text-xl">🎲</span> Start Random Chat
              </div>
            </div>
            
            {/* Friends List - SCROLLBAR HIDDEN HERE */}
            <div className="flex-1 bg-white overflow-y-scroll **scrollbar-hide**">
              {friends == null || friends.length === 0 ? (
                <div className="p-4 text-gray-500 text-center mt-8">No friends yet. Add some!</div>
              ) : (
                <div>
                  {friends.map(friend => (
                    <div
                      className="p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition duration-150 flex items-center gap-3"
                      onClick={() => {
                        setUser(friend.id);
                        setname(friend.name);
                      }}
                      key={friend.id}
                    >
                      <div className="w-10 h-10 bg-indigo-200 rounded-full flex items-center justify-center text-indigo-800 font-bold text-sm">
                        {friend.name ? friend.name[0].toUpperCase() : 'U'}
                      </div>
                      <div className="font-medium text-gray-800">{friend.name}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          
          {/* --- Chat Window --- */}
          <div className="flex-1 min-w-0 h-full">
            {/* The Chat component will inherit this container's size */}
            {/* Note: If the Chat component itself contains a scrolling area, you must also apply scrollbar-hide inside the Chat component's JSX */}
            <Chat toUser={user} username={name} setToUser={setUser}/>
          </div>
        </div>
      ) : (
        // --- Welcome/Authentication Screen (User Logged Out) ---
        <div className='bg-gradient-to-br from-indigo-500 to-purple-600 flex flex-col justify-center items-center w-full h-screen'>
          <div className="bg-white p-10 rounded-2xl shadow-2xl text-center">
            <h1 className="text-3xl font-extrabold text-gray-800 mb-6">Welcome to Chat App!</h1>
            
            <div className="flex gap-4 my-8 justify-center">
              <button 
                onClick={() => navigate("/signup")}
                className='bg-indigo-600 text-white px-6 py-3 rounded-full font-bold shadow-md hover:bg-indigo-700 transition duration-300 transform hover:scale-105'
              >
                Sign Up
              </button>
              <button 
                onClick={() => navigate("/signin")}
                className='bg-white text-indigo-600 border border-indigo-600 px-6 py-3 rounded-full font-bold shadow-md hover:bg-indigo-50 transition duration-300 transform hover:scale-105'
              >
                Sign In
              </button>
            </div>
            
            <p className="text-sm text-gray-500">Join the conversation now.</p>
          </div>
        </div>
      )}
    </div>
  );

}