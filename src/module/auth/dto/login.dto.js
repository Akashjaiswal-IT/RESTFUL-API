import Joi from "joi";
import BaseDto from "../../../common/dto/base.dto.js";

class LoginDto extends BaseDto {
  static schema = Joi.object({
    email: Joi.string().email().required().max(255),
    password: Joi.string()
      .min(8)
      .required()
      .messages({
        'string.empty': 'Invalid email or password.',
        'string.min': 'Invalid email or password.',
        'any.required': 'Invalid email or password.',
      }),
  });
}

export default LoginDto;
