import { useEffect , useRef, useState } from "react";
import { useSocket } from "../hooks/usesocket"
import axios from "axios";

type Chat = {
  from : string ;
  to : string ;
  text : string ;
  timestamp : number ;
} ;

export default function Chat ({toUser , username , setToUser} : {
  toUser : string ,
  username : string ,
  setToUser : (val : string) => void
}) {
  console.log(toUser) ;
  console.log(username) ;
  const socket = useSocket() ;
  const [message , setmessage] = useState("") ;
  const [to , setto] = useState("") ;
  const [skipped , setSkipped] = useState(false) ;
  const [name , setname] = useState(username) ;
  const [chats , setchats] = useState<Chat[]>([]) ;
  const [istyping , setistyping] = useState(false) ;
  const [isRequest , setIsRequest] = useState(false) ;
  const [isfriends , setIsFriends] = useState(false) ;
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const uId : string = localStorage.getItem("uId") as string ;
  console.log(isfriends) ;
  console.log(chats) ;

  function pushMessage(newMsg: Chat) {
  setchats(prev => {
    const next = [...prev, newMsg];
    // no need to re-sort if you always append and maintain ascending invariant
    // but safe to re-sort if timestamps might be inconsistent:
    next.sort((a, b) => a.timestamp - b.timestamp);
    return next;
    });
    }

  async function getMessages() {
    const msg1 = await axios.post("http://localhost:3000/chat" , {
      from : uId,
      to : to
    })
    const msg2 = await axios.post("http://localhost:3000/chat" , {
      from : to,
      to : uId
    })
    const res1 = msg1.data.msg ;
    const res2 = msg2.data.msg ;
    const chat = [...res1 , ...res2] ;
    chat.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    setchats(chat) ;
  }

  useEffect(() => {
    if (toUser !== "random" && toUser !== ""){
    setto(toUser) ;
    setname(username) ;
    setIsFriends(true) ;
    getMessages() ;
   }
    if (!socket){
      return ;
    } 
    const sendGetUser = () => {
      if (socket.readyState === WebSocket.OPEN) {
        console.log("send get User") ;
        setchats([]) ;
        socket.send(JSON.stringify({ type: "get_user" }));
      } else {
        console.log("sendGetUser called but socket state =", socket.readyState);
      }
    };

    let openListenerAdded = true ;
    if (toUser == "random"){
      setIsFriends(false) ;
      openListenerAdded = false ;
    }

    if (toUser == "random"){
      if (socket.readyState === WebSocket.OPEN) {
      sendGetUser();
    } else {
      socket.addEventListener("open", sendGetUser );
      openListenerAdded = true ;
    }
    }

    const onMessage = (e : MessageEvent) => {
    const msg = JSON.parse(e.data) ;
    if (msg.type == "user_got"){
      setchats([]) ;
      setto(msg.to) ;
    }
    if (msg.type === "chat" || msg.type === "friend_chat") {
  // prefer server timestamp if sent; fallback to Date.now()
     const ts = msg.timestamp ?? Date.now();
    pushMessage({ from: msg.from, to: to, text: msg.text, timestamp: ts });
    }
    if (msg.type == "friend_chat_send"){
      console.log("yes")
    }
    if (msg.type == "typing"){
      console.log(msg.type) ;
      setistyping(true) ; 
    }
    if (msg.type == "friend_req"){
      setIsRequest(true) ;
    }
    if (msg.type == "req_accept") {
      console.log(msg) ;
      setIsFriends(true) ;
    }
    if (msg.type == "req_reject") {
      console.log(msg) ;
      setIsFriends(false) ;
    }
    if (msg.type == "skipped") {
      console.log("skipped") ;
      setchats([]) ;
      setSkipped(true) ;
      setto("") ;
    }
  }

  socket.addEventListener("message" , onMessage) ;

  return () => {
    socket.removeEventListener("message" , onMessage) ;
    if (openListenerAdded){
      socket.removeEventListener("open" , sendGetUser) ;
    }
  }

  }, [socket , to , toUser]) ;

  useEffect(() => {
    const timeout = setTimeout(() => {
      setistyping(false) ;
    }, 1000);
    return () => {
      clearTimeout(timeout) 
    }
  }, [istyping]) ;

  useEffect(() => {
  messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
}, [chats]);


  function handleSend () {
    const ts = Date.now();
    if (toUser == "random"){
      socket.send(JSON.stringify({
      type : "chat" ,
      to : to ,
      text : message
    }))
    }else {
      socket.send(JSON.stringify({
      type : "friend_chat" ,
      to : to ,
      text : message
    }))
    }
    pushMessage({ from: uId, to, text: message, timestamp: ts });
    setmessage("") ;
  }

  function handleReqSend () {
    socket.send(JSON.stringify({
      type : "friend_req" ,
      to : to
    }))
  }

  function handleReqAccept () {
    socket.send(JSON.stringify({
      type : "req_accept" ,
      to : to
    }))
  }

  function handleReqReject () {
    socket.send(JSON.stringify({
      type : "req_reject" ,
      to : to
    }))
    setIsRequest(false) ;
  }

  function handlechange (e : React.ChangeEvent<HTMLInputElement>) {
    setmessage(e.target.value) ;
    socket.send(JSON.stringify({
      type : "typing" ,
      to : to
    }))
  }

  function handleSkip () {
    setchats([]) ;
    socket.send(JSON.stringify({
      type : "skipped" ,
      to : to
    })) ;
  }

  function findNext () {
    socket.send(JSON.stringify({ type: "get_user" }));
  }
  
  return (
    <div className="h-screen bg-gray-900 flex justify-center items-center p-4">
      {toUser ? (
        <div className="w-full h-full flex justify-center">
          {to === "" ? (
            // Finding User State
            <div className="bg-gray-800 bg-opacity-75 mx-auto w-full h-full flex flex-col justify-center items-center rounded-xl shadow-2xl">
              <div className="text-2xl font-bold text-white animate-pulse p-5 rounded-lg bg-indigo-700 shadow-xl">
                {skipped ? <div><button onClick={() => findNext()}>Find Next</button> <button onClick={() => {
                          setToUser("") ;
                        }}>Home</button></div>:<div>Finding a User...</div>}
              </div>
            </div>
          ) : (
            // Active Chat State
            <div className="bg-gray-800 mx-auto w-[98%] md:w-[70%] lg:w-[50%] h-full flex flex-col rounded-xl shadow-3xl border border-gray-700 overflow-hidden">
              
              {/* --- Header --- */}
              <div className="w-full h-18 bg-gradient-to-r from-indigo-700 to-purple-800 flex justify-between px-5 items-center shadow-lg z-10">
                <div className="font-bold text-white text-xl">
                  {toUser === "random" ? (
                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => {
                          setToUser("") ;
                        }}
                        className="text-red-500 hover:text-red-400 transition p-1 cursor-pointer text-shadow-red-500 text-shadow-sm font-extrabold"
                        title="Go Back"
                      >
                       ❌
                     </button>
                      <div>Random Chat</div>
                    </div>
                  ) : (
                    <div>{name}</div>
                  )}
                </div>
                
                {isfriends === false ? (
                  <div className="flex gap-3">
                    {isRequest === false ? (
                      <button 
                        onClick={() => handleReqSend()}
                        className="bg-indigo-500 text-white px-4 py-2 rounded-full text-sm font-semibold hover:bg-indigo-600 transition shadow-md"
                      >
                        Request
                      </button>
                    ) : (
                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleReqAccept()}
                          className="bg-green-600 text-white px-4 py-2 rounded-full text-sm font-semibold hover:bg-green-700 transition shadow-md"
                        >
                          Accept
                        </button>
                        <button 
                          onClick={() => handleReqReject()}
                          className="bg-red-600 text-white px-4 py-2 rounded-full text-sm font-semibold hover:bg-red-700 transition shadow-md"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                    <button 
                      onClick={() => handleSkip()}
                      className="bg-gray-600 text-white px-4 py-2 rounded-full text-sm font-semibold hover:bg-gray-700 transition shadow-md"
                    >
                      Skip
                    </button>
                  </div>
                ) : null}
              </div>
              
              {/* --- Messages Area --- */}
              <div className="flex-1 overflow-y-scroll p-6 space-y-5 bg-gray-900 scrollbar-hide"> 
                {chats.length <= 0 ? (
                  <div className="text-center text-gray-500 pt-10 text-lg">Say hello! 👋</div>
                ) : (
                  <div>
                    {chats.map(c => (
                      <div
                        key={Math.random()}
                        className={`flex py-1 ${c.from === uId ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-xs lg:max-w-md px-5 py-3 rounded-2xl shadow-lg text-white ${
                            c.from === uId 
                              ? 'bg-indigo-600 rounded-br-md' 
                              : 'bg-gray-700 rounded-tl-md'
                          }`}
                        >
                          {c.text}
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>
              
              {/* --- Typing Indicator --- */}
              {istyping === true ? (
                <div className="absolute bottom-22 md:bottom-24 left-1/2 transform -translate-x-1/2 text-md italic text-gray-400 p-2 bg-gray-800 rounded-lg shadow-inner">
                  Typing...
                </div>
              ) : null}
              
              {/* --- Input Area --- */}
              <div className="w-full h-20 gap-2 bg-gray-800 flex justify-between items-center px-5 border-t border-gray-700 shadow-inner z-10">
                <div className="h-full w-[85%] flex items-center">
                  <input 
                    value={message} 
                    onChange={(e) => handlechange(e)} 
                    type="text" 
                    placeholder="Type your message..." 
                    className="w-full bg-gray-700 text-white h-12 border border-gray-600 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 rounded-xl px-4 transition outline-none placeholder-gray-400" 
                    onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
                  />
                </div>
                <div className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-bold rounded-xl shadow-lg hover:from-indigo-600 hover:to-purple-700 transition">
                  <button onClick={() => handleSend()} className="p-3 px-6">Send</button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        // Welcome Screen State
        <div className="w-full h-screen bg-gradient-to-br from-indigo-900 to-gray-900 flex flex-col justify-center items-center space-y-8 p-6 rounded-xl shadow-3xl">
          <div className="bg-white text-indigo-800 p-7 text-4xl font-extrabold rounded-2xl shadow-xl transform hover:scale-105 transition duration-300 animate-fade-in">
            Welcome Back! ✨
          </div>
          <div className="bg-white text-gray-800 p-5 text-2xl font-semibold rounded-2xl shadow-lg animate-fade-in delay-200">
            Have a Chat with Friends or Discover New Ones!
          </div>
        </div>
      )}
    </div>
  );

  
}