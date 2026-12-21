import axios from "axios";


const api= axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000"
});

api.interceptors.request.use(
    (config)=>{
        const token= localStorage.getItem("finpilot_token");
        if(token){
            config.headers.Authorization=`Bearer ${token}`;
        }
        return config;
    },
    (error)=>{
        return Promise.reject(error);
    }
)

export const getSpendingInsights = () => {
    return api.get("/api/ai/spending-insights");
};

export const getMonthlySummary = ()=>{
    return api.get("/api/ai/monthly-summary");
}

export const getCategorySpending = () => {
  return api.get("/api/ai/category-spending");
};

export const getMonthlyTrend = () => {
    return api.get("/api/ai/monthly-trend");
};

export const getTransactions= ()=>{
    return api.get("/api/transactions");
};

export const addTransaction= (transactionData)=>{
    return api.post("/api/transactions", transactionData);
};

export const updateTransaction = (id, transactionData)=>{
    return api.put(`/api/transactions/${id}`, transactionData);
}

export const deleteTransaction = (id)=>{
    return api.delete(`/api/transactions/${id}`)
}

export const categorizeTransaction = (description)=>{
    return api.post('/api/ai/categorize',{description});
}

export const loginUser= (loginData)=>{
    return api.post("/api/auth/login", loginData);
}

export const registerUser = (registerData) => {
    return api.post("/api/auth/register", registerData);
};

export const getUserProfile=()=>api.get("/api/auth/profile");

export const getBudgets = () => {
    return api.get("/api/budgets");
};

export const addBudget = (budgetData) => {
    return api.post("/api/budgets", budgetData);
};

export const updateBudget = (id, budgetData) => {
    return api.put(`/api/budgets/${id}`, budgetData);
};

export const deleteBudget = (id) => {
    return api.delete(`/api/budgets/${id}`);
};


export const getBudgetPerformance = () => {
    return api.get("/api/budgets/performance");
};


export default api;