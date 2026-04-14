const express = require("express");
const app = express();
const userModel = require("./models/user");
const postModel = require("./models/post");
const path = require("path");
const cookieParser = require("cookie-parser");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken")
const upload = require("./config/multerConfig");



app.set("view engine", "ejs");
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use(cookieParser());


app.get("/", (req, res) => {
    res.render("index");
})
app.get("/login", (req, res) => {
    res.render("login");
})
app.get("/profile", isLoggedIn, async(req, res) => {
    
    let user = await userModel.findOne({email:req.user.email}).populate("posts")
    
    res.render("profile",{user});
})
app.get("/profile/upload",isLoggedIn,(req,res)=>{
    res.render("profileupload")
})
app.get("/logout", async (req, res) => {
    res.clearCookie("token");
    res.redirect("/login");

})
app.get("/like/:id",isLoggedIn,async(req,res)=>{
    let id = req.params.id;
   let post = await postModel.findById(id).populate("user");
   if(post.likes.indexOf(req.user.userid) === -1){
      post.likes.push(req.user.userid);
   }else{
    post.likes.splice(post.likes.indexOf(req.user.userid),1);

   }
   
   await post.save();
   res.redirect("/profile");

})
app.get("/edit/:id",isLoggedIn,async(req,res)=>{
    let id = req.params.id;
    let post = await postModel.findById(id);
    res.render("edit",{post});

})

app.post("/register", async (req, res) => {
    // res.send(req.body)
    let { username, name, age, email, password } = req.body;

    let user = await userModel.findOne({ email });
    if (user) {
        return res.status(500).send("user already exists.")
    }

    bcrypt.genSalt(10, (err, salt) => {
        bcrypt.hash(password, salt, async (err, hash) => {
            // console.log(hash);
            let user = await userModel.create({
                username,
                name,
                age,
                email,
                password: hash
            })

            // res.send(user);
            let token = jwt.sign({ email, userid: user._id }, "babu");
            res.cookie("token", token);
            res.send("registered successfully")

        })
    })


})

app.post("/login", async (req, res) => {
    let { email, password } = req.body;
    const user = await userModel.findOne({ email });
    if (!user) {
        return res.status(500).send("Something went wrong");

    }
    bcrypt.compare(password, user.password, (err, result) => {
        if (result) {
            let token = jwt.sign({ email, userid: user._id }, "babu");
            res.cookie("token", token);
            // res.send("login successfull");
            res.redirect("/profile");

        } else {
            res.status(500).send("Something went wrong");
        }
    })
})

app.post("/post",isLoggedIn,async(req,res)=>{
    let {content} = req.body;
    let user = await userModel.findOne({email:req.user.email})
    let post = await postModel.create({
        user:user._id,
        content

    })
    user.posts.push(post._id);
    await user.save();
    res.redirect("/profile");

    
})
app.post("/update/:id",isLoggedIn,async(req,res)=>{
    let postid = req.params.id;
    let {content} = req.body;
    let updatePost = await postModel.findByIdAndUpdate(postid,{
        content
    })
    res.redirect("/profile");


})

app.post("/upload",upload.single("image"),isLoggedIn,async(req,res)=>{
    // console.log(req.file)
    let {email} = req.user;
    let user = await userModel.findOneAndUpdate({email},{
        profilepic:req.file.filename
    })
    res.redirect("/profile")
})
function isLoggedIn(req, res, next) {
    const token = req.cookies.token;
    if (!token) {
        return res.redirect("/login");
    }
    let data = jwt.verify(token, "babu");
    req.user = data;
    next();
}

app.listen(3000);