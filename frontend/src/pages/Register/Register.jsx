import React from "react";
import {Link, useNavigate} from "react-router-dom";
import {useState} from "react";
import './register.css';
import { registerUser } from "../../services/authApi";

const Register = () =>{
    const [inputs,setInputs]=useState({
        name:"",
        email:"",
        password:"",
        phone_no: "",
    })

    const [err,setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();
    const handleChange = e =>{
        setInputs(prev=>({...prev,[e.target.name]:e.target.value}))
    }
    
    const handleSubmit = async(e)=>{
        e.preventDefault();
        setLoading(true);
        setError(null);
        try{
            await registerUser(inputs);
            setLoading(false);
            navigate("/login");
        }catch(err){
            setLoading(false);
            console.error("Registration error:", err);
            // Extract error message from various response formats
            if (err.response?.data?.message) {
                setError(err.response.data.message);
            } else if (err.response?.data?.error) {
                setError(err.response.data.error);
            } else if (err.response?.data) {
                setError(typeof err.response.data === 'string' ? err.response.data : "Registration failed");
            } else if (err.message) {
                setError(err.message);
            } else {
                setError("Registration failed. Please try again.");
            }
        }
    }

    return(
        <div className="login-container">
        <div className="login-box">
        <div className="split-text-container">
    <span className="text-part left">Welcome</span>
</div>
            <p className="subtitle">Please fill in your details</p>
            <form onSubmit={handleSubmit} className="login-form">
                <div className="form-group">
                <input required type="text" placeholder="Username" name="name" onChange={handleChange}/>
                </div>
                <div className="form-group">
                <input required type="email" placeholder="Email" name="email" onChange={handleChange}/></div>
                <div className="form-group">
                <input required type="password" placeholder="Password" name="password" onChange={handleChange}/>
                </div>
                <div className="form-group">
                <input type="text" placeholder="Phone No" name="phone_no" onChange={handleChange}/>
                </div>
                
                <div className="button">
                <button type="submit" className="btn btn-border-reveal login-button" disabled={loading}>
                    {loading ? 'Signing Up...' : 'Sign Up'}
                </button>
                <span>Already a user? <Link to="/login" className="custom-link">Login</Link></span>
                </div>
                {err && <p className="error-message">{typeof err === 'string' ? err : err.message || JSON.stringify(err)}</p>}
              
            </form>
        </div>
        </div>  
    )
}

export default Register;
