import mongoose, { Model, model } from "mongoose";
const Schema = mongoose.Schema ;

const User = new Schema({
  name : {type : String , require : true } ,
  username : {type : String , require : true , unique : true} ,
  password : {type : String , require : true } ,
  friends : [{type : Schema.ObjectId , ref : "user"}]
})

const Chats = new Schema ({
  from : {type : Schema.ObjectId , ref : "user" , require : true} ,
  to : {type : Schema.ObjectId , ref : "user" , require : true} ,
  text : {type : String} 
} , {
  timestamps : true
})

export const usermodel = model("user" , User) ;
export const chatmodel = model("chat" , Chats) ;
