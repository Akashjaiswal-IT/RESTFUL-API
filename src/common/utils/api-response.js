class ApiResponse {
    constructor(statusCode, message, data) {
        this.statusCode = statusCode;
        this.message = message;
        this.data = data;
    }

    static ok(res, message = "Success", data = null) {
        return res.status(200).json({
            statusCode: 200,
            message,
            data,
        });
    }

    static created(res, message = "Resource Created", data = null) {
        return res.status(201).json({
            statusCode: 201,
            message,
            data,
        });
    }

    static noContent(res) {
        return res.sendStatus(204);
    }

}

export default ApiResponse;