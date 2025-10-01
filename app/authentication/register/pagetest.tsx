import React, { useState } from "react";

export const Register = (): JSX.Element => {
  const [formData, setFormData] = useState({
    email: "drwho@gmail.com",
    username: "",
    password: "",
    confirmPassword: "",
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Handle form submission logic here
    console.log("Form submitted:", formData);
  };

  const handleLoginClick = () => {
    // Handle navigation to login page
    console.log("Navigate to login");
  };

  const handleBackClick = () => {
    // Handle back navigation
    console.log("Navigate back");
  };

  return (
    <div className="relative w-[1440px] h-[1024px] bg-[#076535] overflow-hidden">
      <div className="absolute w-[123.75%] h-[42.68%] top-[30.86%] left-[-7.50%] shadow-[3px_-2px_8.2px_#87bd4042]">
        <div className="absolute w-[91.75%] h-[130.21%] top-[31.58%] left-0 bg-[#fafcff]" />

        <img
          className="absolute w-full h-[35.88%] top-0 left-[6.06%]"
          alt="Vector"
          src={vector1}
        />

        <img
          className="absolute w-[44.35%] h-[23.80%] top-0 left-[6.06%]"
          alt="Vector"
          src={vector2}
        />

        <img
          className="absolute w-[43.10%] h-[22.34%] top-[2.73%] left-[53.27%]"
          alt="Vector"
          src={vector3}
        />
      </div>

      <header className="absolute w-[16.52%] h-[5.15%] top-[43.46%] left-[35.90%] flex">
        <h1 className="flex-1 w-[237.9px] [font-family:'Secular_One-Regular',Helvetica] font-normal text-[#010101] text-[35.9px] tracking-[0] leading-[normal]">
          DAFTAR
        </h1>
      </header>

      <form
        onSubmit={handleSubmit}
        className="absolute w-[27.99%] h-[28.27%] top-[52.15%] left-[35.90%]"
      >
        <div className="absolute w-[86.32%] h-[13.57%] top-[86.43%] left-[11.69%] bg-white rounded-[8.98px] border-[1.12px] border-solid border-[#dfe5ef]">
          <input
            type="password"
            value={formData.confirmPassword}
            onChange={(e) =>
              handleInputChange("confirmPassword", e.target.value)
            }
            placeholder="Isikan password lagi"
            className="text-[#8b8b8b] absolute h-[62.86%] top-[20.00%] left-[calc(50.00%_-_157px)] w-[322px] [font-family:'Baloo_Bhai_2-Medium',Helvetica] font-medium text-[16.8px] tracking-[0] leading-[normal] bg-transparent border-none outline-none placeholder:text-[#8b8b8b]"
            aria-label="Konfirmasi Password"
          />
        </div>

        <label className="absolute w-[41.21%] h-[12.40%] top-[76.74%] left-[11.69%] [font-family:'Baloo_Bhai_2-Medium',Helvetica] font-medium text-[#010101] text-lg tracking-[0] leading-[normal]">
          Konfirmasi Password
        </label>

        <div className="top-[60.47%] absolute w-[86.32%] h-[13.57%] left-[11.69%] bg-white rounded-[8.98px] border-[1.12px] border-solid border-[#dfe5ef]">
          <input
            type="password"
            value={formData.password}
            onChange={(e) => handleInputChange("password", e.target.value)}
            placeholder="Isikan password"
            className="text-[#8b8b8b] absolute h-[62.86%] top-[20.00%] left-[calc(50.00%_-_157px)] w-[322px] [font-family:'Baloo_Bhai_2-Medium',Helvetica] font-medium text-[16.8px] tracking-[0] leading-[normal] bg-transparent border-none outline-none placeholder:text-[#8b8b8b]"
            aria-label="Password"
          />
        </div>

        <label className="absolute w-[33.89%] h-[12.40%] top-[50.78%] left-[4.18%] [font-family:'Baloo_Bhai_2-Medium',Helvetica] font-medium text-[#010101] text-lg text-center tracking-[0] leading-[normal]">
          Password
        </label>

        <div className="top-[34.50%] absolute w-[86.32%] h-[13.57%] left-[11.69%] bg-white rounded-[8.98px] border-[1.12px] border-solid border-[#dfe5ef]">
          <input
            type="text"
            value={formData.username}
            onChange={(e) => handleInputChange("username", e.target.value)}
            placeholder="Masukin username"
            className="text-[#8b8b8b] absolute h-[62.86%] top-[20.00%] left-[calc(50.00%_-_157px)] w-[322px] [font-family:'Baloo_Bhai_2-Medium',Helvetica] font-medium text-[16.8px] tracking-[0] leading-[normal] bg-transparent border-none outline-none placeholder:text-[#8b8b8b]"
            aria-label="Username"
          />
        </div>

        <label className="absolute w-[33.89%] h-[12.40%] top-[24.81%] left-[4.73%] [font-family:'Baloo_Bhai_2-Medium',Helvetica] font-medium text-[#010101] text-lg text-center tracking-[0] leading-[normal]">
          Username
        </label>

        <div className="top-[9.69%] absolute w-[86.32%] h-[13.57%] left-[11.69%] bg-white rounded-[8.98px] border-[1.12px] border-solid border-[#dfe5ef]">
          <input
            type="email"
            value={formData.email}
            onChange={(e) => handleInputChange("email", e.target.value)}
            className="text-[#076535] absolute h-[62.86%] top-[20.00%] left-[calc(50.00%_-_157px)] w-[322px] [font-family:'Baloo_Bhai_2-Medium',Helvetica] font-medium text-[16.8px] tracking-[0] leading-[normal] bg-transparent border-none outline-none"
            aria-label="Email"
          />
        </div>

        <label className="absolute w-[33.89%] h-[12.40%] top-0 left-0 [font-family:'Baloo_Bhai_2-Medium',Helvetica] font-medium text-[#010101] text-lg text-center tracking-[0] leading-[normal]">
          Email
        </label>
      </form>

      <div className="absolute h-[9.64%] top-[86.52%] left-[calc(50.00%_-_174px)] w-[348px]">
        <div className="absolute h-[38.64%] top-[61.36%] left-[calc(50.00%_-_126px)] w-[228px] flex">
          <p className="flex-1 w-[261.55px] [font-family:'Baloo_Bhai_2-Regular',Helvetica] font-normal text-transparent text-[15.7px] text-center tracking-[0] leading-[normal]">
            <span className="text-black">Sesudah punya akun?&nbsp;&nbsp; </span>

            <button
              type="button"
              onClick={handleLoginClick}
              className="[font-family:'Baloo_Bhai_2-SemiBold',Helvetica] font-semibold text-[#87bd40] underline bg-transparent border-none cursor-pointer"
            >
              Login
            </button>
          </p>
        </div>

        <div className="absolute w-full h-[56.82%] top-0 left-0">
          <button
            type="submit"
            form="register-form"
            className="absolute w-[45.16%] h-full top-[-20.00%] left-[28.39%] bg-[#87bd40] rounded-[8.98px] shadow-light-drop-shadow border-none cursor-pointer"
            onClick={handleSubmit}
          />

          <span className="absolute h-[62.38%] top-[-2.00%] left-[calc(50.00%_-_72px)] w-[150px] [font-family:'Baloo_Bhai_2-Medium',Helvetica] font-medium text-[#fbfdff] text-[21.3px] text-center tracking-[0] leading-[normal] pointer-events-none">
            Daftar
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={handleBackClick}
        className="absolute w-[2.78%] h-[3.91%] top-[3.81%] left-[2.29%] bg-[url(/arrow-left-circle.svg)] bg-[100%_100%] border-none cursor-pointer"
        aria-label="Go back"
      />

      <div className="absolute w-[19.79%] h-[12.63%] top-[10.16%] left-[40.35%] bg-[url(/kalbe-logo-2.png)] bg-cover bg-[50%_50%]">
        <img
          className="absolute w-full top-0 left-0 h-[129px] mix-blend-screen aspect-[2.21] object-cover"
          alt="Kalbe logo"
          src={kalbeLogo4}
        />

        <img
          className="absolute w-full top-0 left-0 h-[129px] mix-blend-screen aspect-[2.21] object-cover"
          alt="Kalbe logo"
          src={kalbeLogo3}
        />
      </div>

      <div className="absolute w-[18.83%] h-[11.89%] top-[21.29%] left-[46.18%] flex">
        <div className="flex-1 w-[271.18px] [font-family:'Baloo_Bhai_2-Regular',Helvetica] font-normal text-white text-[20.1px] tracking-[0] leading-[normal]">
          Selamat datang kembali
        </div>
      </div>
    </div>
  );
};
