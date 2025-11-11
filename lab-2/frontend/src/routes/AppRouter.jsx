<Routes>
  {/* Public Routes */}
  <Route path="/" element={<SignIn />} />
  <Route path="/register" element={<Register />} />

  {/* User View */}
  <Route element={<ProtectedRoute roles={['user']} />}>
    <Route path="/user/home" element={<Home />} />
    <Route path="/user/search" element={<SearchResults />} />
    <Route path="/user/business/:id" element={<BusinessView />} />
    <Route path="/user/booking/:serviceId" element={<Booking />} />
    <Route path="/user/payment" element={<Payment />} />
  </Route>

  {/* Employee View */}
  <Route element={<ProtectedRoute roles={['employee']} />}>
    <Route path="/employee/dashboard" element={<Dashboard />} />
    <Route path="/employee/orders" element={<OrderManagement />} />
    <Route path="/employee/payment" element={<PaymentFlow />} />
    <Route path="/employee/history" element={<OrderHistory />} />
  </Route>

  {/* Admin View */}
  <Route element={<ProtectedRoute roles={['admin']} />}>
    <Route path="/admin/employees" element={<EmployeeManagement />} />
    <Route path="/admin/businesses" element={<BusinessManagement />} />
    <Route path="/admin/orders" element={<OrderManagement />} />
    <Route path="/admin/catalog" element={<CatalogManagement />} />
  </Route>
</Routes>
