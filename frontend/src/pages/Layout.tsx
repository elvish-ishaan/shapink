import { Outlet, Link } from "react-router";

const Layout = () => {
  return (
    <>
      {/* <nav className=" flex border ">
        <ul className=" flex">
          <li>
            <Link to="/">Home</Link>
          </li>
          <li>
            <Link to="/blogs">Blogs</Link>
          </li>
          <li>
            <Link to="/contact">Contact</Link>
          </li>
        </ul>
      </nav> */}

      <Outlet />
    </>
  )
};

export default Layout;