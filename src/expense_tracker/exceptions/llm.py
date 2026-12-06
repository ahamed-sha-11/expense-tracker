class LLMCredentialsAlreadyExistsException(Exception):
    def __init__(self, user_id: int):
        self.user_id = user_id
        super().__init__("LLM credentials are already saved for this user, multi model architecture will be supported in the future")


class LLMCredentialsNotFoundException(Exception):
    def __init__(self, user_id: int):
        self.user_id = user_id
        super().__init__("No LLM credentials are saved for this user")


class LLMRequestFailedException(Exception):
    # Raised when calling the model fails for a reason this app doesn't define itself
    # (Gemini rejected the request, the key is wrong, the tool schema is invalid, ...).
    # The original error is kept as the cause and written to the log.
    def __init__(self):
        super().__init__("The assistant couldn't get an answer from the AI model")
