import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "@/components/Layout/MainLayout";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import TripApply from "@/pages/Trip/TripApply";
import TripList from "@/pages/Trip/TripList";
import TripDetail from "@/pages/Trip/TripDetail";
import TripRecommend from "@/pages/Trip/TripRecommend";
import ApprovalCenter from "@/pages/Approval";
import ReimburseApply from "@/pages/Reimburse/ReimburseApply";
import ReimburseList from "@/pages/Reimburse/ReimburseList";
import AdminDashboard from "@/pages/Admin/AdminDashboard";
import ForecastAnalysis from "@/pages/Admin/ForecastAnalysis";
import ReportCenter from "@/pages/Admin/ReportCenter";
import PolicyConfig from "@/pages/Admin/PolicyConfig";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        
        <Route element={<MainLayout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          
          <Route path="/trip/apply" element={<TripApply />} />
          <Route path="/trip/list" element={<TripList />} />
          <Route path="/trip/detail/:id" element={<TripDetail />} />
          <Route path="/trip/recommend/:id" element={<TripRecommend />} />
          
          <Route path="/approval" element={<ApprovalCenter />} />
          
          <Route path="/reimburse/apply" element={<ReimburseApply />} />
          <Route path="/reimburse/list" element={<ReimburseList />} />
          
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/forecast" element={<ForecastAnalysis />} />
          <Route path="/admin/reports" element={<ReportCenter />} />
          <Route path="/admin/policy" element={<PolicyConfig />} />
        </Route>
        
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}
