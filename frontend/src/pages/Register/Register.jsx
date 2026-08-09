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
    const [validationError, setValidationError] = useState(null);

    const navigate = useNavigate();
    const handleChange = e =>{
        setInputs(prev=>({...prev,[e.target.name]:e.target.value}))
        if (validationError) setValidationError(null);
    }

    const validateForm = () => {
        const name = inputs.name.trim();
        const email = inputs.email.trim();
        const password = inputs.password;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!name || !email || !password) {
            return "Name, email, and password are required.";
        }

        if (!emailRegex.test(email)) {
            return "Enter a valid email address.";
        }

        if (password.length < 8) {
            return "Password must be at least 8 characters long.";
        }

        return null;
    };
    
    const handleSubmit = async(e)=>{
        e.preventDefault();
        const formError = validateForm();
        if (formError) {
            setValidationError(formError);
            return;
        }

        setLoading(true);
        setError(null);
        setValidationError(null);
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
            <p className="subtitle" style={{ marginTop: '-8px' }}>
                Required: name, valid email, and password with at least 8 characters.
            </p>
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
                {validationError && <p className="error-message">{validationError}</p>}
                {err && <p className="error-message">{typeof err === 'string' ? err : err.message || JSON.stringify(err)}</p>}
              
            </form>
        </div>
        </div>  
    )
}

export default Register;
