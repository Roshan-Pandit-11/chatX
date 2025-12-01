import {chatmodel, usermodel} from "./db"
import "dotenv/config" ;
import WebSocket, {WebSocketServer} from "ws"
import express from "express" ;
import mongoose from "mongoose";
import cors from "cors" ;
const wss = new WebSocketServer({port : 8080}) ;
const app = express() ;

let corsOptions = {
  "origin": "http://localhost:5173",
  "methods": "GET,HEAD,PUT,PATCH,POST,DELETE",
  "preflightContinue": false,
  "optionsSuccessStatus": 204
}

app.use(express.json()) ;
app.use(cors(corsOptions)) ;

app.post("/signup" , async (req , res) => {
  const data = req.body ;
  try {
    const response = await usermodel.create({
      name : data.name ,
      username : data.username ,
      password : data.password 
    })
    if (response){
      res.json({
        message : "Signup Successfull" ,
        uId : response._id
      })
    }else{
      res.json({
        error : "Soomething went wrong"
      })
    }
  } catch (error) {
    res.json({
      error : error
    })
  }
})

app.post("/signin" , async (req , res) => {
  const data = req.body ;
  try {
    const response = await usermodel.findOne({
      username : data.username ,
      password : data.password
    })
    if (response){
      res.json({
        message : "Signin Done" ,
        uId : response._id 
      })
    }else{
      res.json({
        error : "Something went wrong"
      })
    }
  } catch (error) {
    res.json({
        error : error
      })
  }
})

app.post("/me" , async (req , res) => {
  const data = req.body ;
  const response = await usermodel.findOne({
    _id : data.uId 
  }) ;
  const users = await usermodel.find({
    _id : {
      $in : response?.friends
    }
  })
  res.json({
    user : users.map(user => ({id : user._id , name : user.name}
    ))
  })
})

app.get("/user/:id" , async (req , res) => {
  const userId = req.params.id ;
  const user = await usermodel.findOne({
    _id : userId
  }) ;
  res.json({
    user : user?.name
  })
})

app.post("/chat" , async(req , res) => {
  const data = req.body ;
  const response = await chatmodel.find({
    from : data.from ,
    to : data.to 
  }).sort({$natural : -1}).limit(10)
  res.json({
    msg : response
  })
})

const allSocket = new Map<string , WebSocket>() ;
let pendingUser : string | null = null ;

wss.on('connection' , (ws) => {
  let uId : string | null = null ;

  ws.on('message' , async (data) => {
    const msg = JSON.parse(data.toString()) ;

    if (msg.type == "register"){
      uId = msg.uId ;
      allSocket.set(msg.uId , ws) ;
      console.log(uId) ;
      return ;
    }

    if (msg.type == "chat"){
      const receiverSocket = allSocket.get(msg.to) ;
      receiverSocket?.send(JSON.stringify({
        type : "chat" ,
        from : uId ,
        text : msg.text
      }))
    }

    if (msg.type == "typing"){
      const receiverSocket = allSocket.get(msg.to) ;
      receiverSocket?.send(JSON.stringify({
        type : "typing" ,
        from : uId
      }))
    }

    if (msg.type == "get_user"){
      console.log(uId) ;
      console.log(pendingUser) ;

      if (pendingUser == null){
        pendingUser = uId ;
        return ;
      }
      else if (pendingUser){
        if (uId == null || pendingUser == uId){
          return ;
        }
        const user1 = allSocket.get(pendingUser) ;
        const user2 = allSocket.get(uId) ;
        user1?.send(JSON.stringify({
          type : "user_got" ,
          from : pendingUser,
          to : uId ,
          text : "Start Chat"
        }))
        user2?.send(JSON.stringify({
          type : "user_got" ,
          from : uId ,
          to : pendingUser ,
          text : "Start Chat"
        }))
        pendingUser = null ;
        return ;
      }
    }

    if (msg.type == "friend_req"){
      const receiverSocket = allSocket.get(msg.to) ;
      receiverSocket?.send(JSON.stringify({
        type : "friend_req" ,
        from : uId ,
        text : "Friend Request" 
      }))
      return ;
    }

    if (msg.type == "req_accept"){
      if (uId == null){
        return ;
      }
      const receiverSocket = allSocket.get(msg.to) ;
      const senderSocket = allSocket.get(uId) ;
      try {
        const user1 = await usermodel.findByIdAndUpdate({
        _id : uId 
      } , {
          $push : {
           friends : msg.to 
          }
      }) ;
        const user2 = await usermodel.findByIdAndUpdate({
        _id : msg.to 
      } , {
          $push : {
           friends : uId 
          }
      }) ;
      receiverSocket?.send(JSON.stringify({
        type : "req_accept" ,
        from : uId ,
        to : msg.to ,
        text : "accepted" 
      }))
      senderSocket?.send(JSON.stringify({
        type : "req_accept" ,
        text : "accepted"
      }))
      } catch (error) {
        receiverSocket?.send(JSON.stringify({
          type : "req_error" ,
          text : "Something went wrong try again"
        }))
        senderSocket?.send(JSON.stringify({
          type : "req_error" ,
          text : "Something went wrong try again"
        }))
      }
      return ;
    }

    if (msg.type == "req_reject"){
      if (uId == null){
        return ;
      }
      const receiverSocket = allSocket.get(msg.to) ;
      const senderSocket = allSocket.get(uId) ;
      receiverSocket?.send(JSON.stringify({
        type : "req_reject" ,
        from : uId ,
        to : msg.to ,
        text : "rejected" 
      }))
      senderSocket?.send(JSON.stringify({
        type : "req_reject" ,
        text : "rejected"
      }))
      return ;
    }

    if (msg.type == "friend_chat"){
      if (!uId){
        return ;
      }
      const response = await chatmodel.create({
        from : uId ,
        to : msg.to ,
        text : msg.text 
      }) ;
      const receiverSocket = allSocket.get(msg.to) ;
      const senderSocket = allSocket.get(uId) ;
      receiverSocket?.send(JSON.stringify({
        type : "friend_chat" ,
        text : msg.text ,
        from : uId 
      })) ;
      senderSocket?.send(JSON.stringify({
        type : "friend_chat_send" ,
        text : msg.text ,
      })) ;
    }

    if (msg.type == "skipped"){
      if (!uId){
        return ;
      }
      const receiverSocket = allSocket.get(msg.to) ;
      receiverSocket?.send(JSON.stringify({
        type : "skipped" 
      }))
      const senderSocket = allSocket.get(uId) ;
      if (pendingUser == null){
        pendingUser = uId ;
        return ;
      } 
      if (pendingUser != uId && pendingUser != null){
        const newuser = allSocket.get(pendingUser) ;
        senderSocket?.send(JSON.stringify({
          type : "user_got" ,
          from : uId ,
          to : pendingUser ,
          text : "Start Chat"
        })) ;
        newuser?.send(JSON.stringify({
          type : "user_got" ,
          from : pendingUser ,
          to : uId ,
          text : "Start Chat"
        })) ;
        pendingUser = null ;
        return ;
      } 
    }

  })

  ws.on("close" , () => {
    if (uId == null){
      return
    }
    allSocket.delete(uId) ;
  })

})

const MONGO : string = process.env.MONGO_URL as string
async function main () {
  const PORT = 3000 ;
  await mongoose.connect(MONGO) ;
  app.listen(PORT , () => {
    console.log(`http://localhost:${PORT}`) ;
  })
}
main() ;